import createContextHook from "@nkzw/create-context-hook";
import { useState, useCallback, useRef } from "react";
import { Platform, Vibration } from "react-native";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import { useLanguage } from "./language-context";
import type { Language } from "@/constants/translations";

export type VoiceLanguage = "en" | "sw" | "luo" | "sheng";

export interface VoiceMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  language: VoiceLanguage;
  timestamp: number;
}

type RecordingState = "idle" | "recording" | "processing" | "speaking";

const STT_URL = "https://toolkit.rork.com/stt/transcribe/";

const VOICE_LANG_MAP: Record<VoiceLanguage, string> = {
  en: "en-KE",
  sw: "sw-KE",
  luo: "en-KE",
  sheng: "sw-KE",
};

function stripMarkdownForSpeech(text: string): string {
  let clean = text;
  clean = clean.replace(/#{1,6}\s*/g, "");
  clean = clean.replace(/\*\*([^*]+)\*\*/g, "$1");
  clean = clean.replace(/\*([^*]+)\*/g, "$1");
  clean = clean.replace(/__([^_]+)__/g, "$1");
  clean = clean.replace(/_([^_]+)_/g, "$1");
  clean = clean.replace(/~~([^~]+)~~/g, "$1");
  clean = clean.replace(/`([^`]+)`/g, "$1");
  clean = clean.replace(/^[\s]*[-*•]\s*/gm, ". ");
  clean = clean.replace(/^[\s]*\d+\.\s*/gm, ". ");
  clean = clean.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  clean = clean.replace(/\n{2,}/g, ". ");
  clean = clean.replace(/\n/g, ". ");
  clean = clean.replace(/\s{2,}/g, " ");
  clean = clean.replace(/\.\s*\./g, ".");
  return clean.trim();
}

const TTS_LANG_MAP: Record<VoiceLanguage, string> = {
  en: "en-US",
  sw: "sw",
  luo: "en-US",
  sheng: "sw",
};

function detectLanguageFromText(text: string): VoiceLanguage {
  const lower = text.toLowerCase();

  const luoWords = ["oyawore", "adwaro", "chulo", "ndiko", "an", "gi", "mar", "biro", "nyisa", "konyiga", "ero", "kamano", "erokamano", "dwaro", "ore", "tiyo", "konyi"];
  const swWords = ["habari", "nataka", "ninahitaji", "ripoti", "taka", "maji", "kulipa", "msaada", "sawa", "asante", "karibu", "ndiyo", "hapana", "bwana", "dada", "kaka", "shida", "tatizo"];
  const shengWords = ["niaje", "maze", "sasa", "poa", "fiti", "buda", "mathee", "dem", "manze", "wasee", "ngori", "keja", "dishi", "rada"];

  let luoScore = 0;
  let swScore = 0;
  let shengScore = 0;

  const words = lower.split(/\s+/);
  for (const w of words) {
    if (luoWords.includes(w)) luoScore += 2;
    if (swWords.includes(w)) swScore += 2;
    if (shengWords.includes(w)) shengScore += 3;
  }

  if (shengScore > 2) return "sheng";
  if (luoScore > swScore && luoScore > 1) return "luo";
  if (swScore > 1) return "sw";
  return "en";
}

function mapAppLanguageToVoice(lang: Language): VoiceLanguage {
  if (lang === "sw") return "sw";
  if (lang === "luo") return "luo";
  return "en";
}

export const [VoiceContext, useVoice] = createContextHook(() => {
  const { currentLanguage } = useLanguage();

  const [state, setState] = useState<RecordingState>("idle");
  const [sessionLanguage, setSessionLanguage] = useState<VoiceLanguage>(mapAppLanguageToVoice(currentLanguage));
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [transcribedText, setTranscribedText] = useState<string>("");
  const [speakAloud, setSpeakAloud] = useState(true);
  const [speechRate, setSpeechRate] = useState(0.9);
  const [speechVolume, setSpeechVolume] = useState(1.0);
  const [lastAssistantText, setLastAssistantText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const webRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);

  const addMessage = useCallback((role: "user" | "assistant", text: string, language?: VoiceLanguage) => {
    const msg: VoiceMessage = {
      id: `vm-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      role,
      text,
      language: language || sessionLanguage,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, msg]);
    if (role === "assistant") {
      setLastAssistantText(text);
    }
    return msg;
  }, [sessionLanguage]);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      Vibration.vibrate(50);
      console.log("[Voice] Starting recording, platform:", Platform.OS);

      if (Platform.OS === "web") {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });

        let mimeType = "audio/webm;codecs=opus";
        if (typeof MediaRecorder !== "undefined" && !MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = "audio/webm";
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = "";
          }
        }
        console.log("[Voice] Web recorder mimeType:", mimeType || "default");

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        webChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            console.log("[Voice] Web chunk received, size:", e.data.size);
            webChunksRef.current.push(e.data);
          }
        };

        recorder.start(250);
        webRecorderRef.current = recorder;
      } else {
        const permission = await Audio.requestPermissionsAsync();
        if (!permission.granted) {
          setError("Microphone permission denied");
          return;
        }

        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording } = await Audio.Recording.createAsync({
          android: {
            extension: ".m4a",
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: ".wav",
            outputFormat: Audio.IOSOutputFormat.LINEARPCM,
            audioQuality: Audio.IOSAudioQuality.HIGH,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          web: {
            mimeType: "audio/webm",
            bitsPerSecond: 128000,
          },
        });

        recordingRef.current = recording;
        console.log("[Voice] Native recording created, URI:", recording.getURI());
      }

      setState("recording");
      console.log("[Voice] Recording started");
    } catch (err: any) {
      console.error("[Voice] Start recording error:", err);
      setError("Failed to start recording. Please check microphone permissions.");
      setState("idle");
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    try {
      try { Vibration.vibrate(50); } catch (vibrateErr) { console.warn("[Voice] Vibrate error:", vibrateErr); }
      setState("processing");
      console.log("[Voice] Stopping recording...");

      const formData = new FormData();

      if (Platform.OS === "web") {
        const recorder = webRecorderRef.current;
        if (!recorder) {
          console.warn("[Voice] No web recorder found");
          setState("idle");
          return null;
        }

        await new Promise<void>((resolve) => {
          recorder.onstop = () => resolve();
          if (recorder.state !== "inactive") {
            recorder.stop();
          } else {
            resolve();
          }
        });

        recorder.stream.getTracks().forEach(track => track.stop());
        webRecorderRef.current = null;

        console.log("[Voice] Web chunks count:", webChunksRef.current.length);
        if (webChunksRef.current.length === 0) {
          setError("No audio was captured. Please try again and speak closer to the microphone.");
          setState("idle");
          return null;
        }

        const mimeType = webChunksRef.current[0]?.type || "audio/webm";
        const blob = new Blob(webChunksRef.current, { type: mimeType });
        console.log("[Voice] Web audio blob size:", blob.size, "type:", mimeType);

        if (blob.size < 1000) {
          setError("Recording was too short. Please hold the mic button and speak.");
          setState("idle");
          return null;
        }

        const file = new File([blob], "recording.webm", { type: mimeType });
        formData.append("audio", file);
      } else {
        const recording = recordingRef.current;
        if (!recording) {
          console.warn("[Voice] No native recording found");
          setState("idle");
          return null;
        }

        const status = await recording.getStatusAsync();
        console.log("[Voice] Recording status before stop:", JSON.stringify(status));

        await recording.stopAndUnloadAsync();
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

        const uri = recording.getURI();
        console.log("[Voice] Recording URI:", uri);
        if (!uri) {
          setError("Recording failed — no audio file created.");
          setState("idle");
          return null;
        }

        const uriParts = uri.split(".");
        const fileType = uriParts[uriParts.length - 1] || "m4a";

        const mimeMap: Record<string, string> = {
          m4a: "audio/mp4",
          wav: "audio/wav",
          mp3: "audio/mpeg",
          webm: "audio/webm",
        };

        const audioFile = {
          uri,
          name: `recording.${fileType}`,
          type: mimeMap[fileType] || `audio/${fileType}`,
        };

        console.log("[Voice] Appending native audio:", audioFile.name, audioFile.type);
        formData.append("audio", audioFile as any);
        recordingRef.current = null;
      }

      const sttLang = VOICE_LANG_MAP[sessionLanguage] || "en-KE";
      console.log("[Voice] Sending to STT, language hint:", sessionLanguage, "locale:", sttLang);
      formData.append("language", sttLang);

      const response = await fetch(STT_URL, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        console.error("[Voice] STT HTTP error:", response.status, errBody);
        throw new Error(`STT failed: ${response.status}`);
      }

      const result = await response.json();
      console.log("[Voice] STT result:", JSON.stringify(result));

      const text = (result.text || "").trim();
      if (!text) {
        setError("Could not understand audio. Please speak clearly and try again.");
        setState("idle");
        return null;
      }

      setTranscribedText(text);
      setState("idle");

      const detected = detectLanguageFromText(text);
      if (detected !== sessionLanguage) {
        console.log("[Voice] Language detected:", detected, "switching from", sessionLanguage);
        setSessionLanguage(detected);
      }

      return text;
    } catch (err: any) {
      console.error("[Voice] Stop recording error:", err);
      setError("Failed to process audio. Please try again.");
      setState("idle");
      return null;
    }
  }, [sessionLanguage]);

  const cancelRecording = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        const recorder = webRecorderRef.current;
        if (recorder && recorder.state !== "inactive") {
          recorder.stop();
          recorder.stream.getTracks().forEach(track => track.stop());
        }
        webRecorderRef.current = null;
      } else {
        const recording = recordingRef.current;
        if (recording) {
          try {
            await recording.stopAndUnloadAsync();
          } catch (e) {
            console.warn("[Voice] Cancel stop error (may already be stopped):", e);
          }
          await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
        }
        recordingRef.current = null;
      }
    } catch (err) {
      console.error("[Voice] Cancel recording error:", err);
    }
    setState("idle");
  }, []);

  const speak = useCallback(async (text: string, lang?: VoiceLanguage) => {
    if (!speakAloud) return;

    const voiceLang = lang || sessionLanguage;
    const ttsLang = TTS_LANG_MAP[voiceLang];

    const cleanText = stripMarkdownForSpeech(text);
    console.log("[Voice] Speaking in", ttsLang, ":", cleanText.substring(0, 50));
    setState("speaking");

    try {
      if (Platform.OS === "web") {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = ttsLang;
        utterance.rate = speechRate;
        utterance.volume = speechVolume;
        utterance.onend = () => setState("idle");
        utterance.onerror = (e) => {
          console.warn("[Voice] Web TTS error event:", e);
          setState("idle");
        };
        window.speechSynthesis.speak(utterance);
      } else {
        Speech.speak(cleanText, {
          language: ttsLang,
          rate: speechRate,
          volume: speechVolume,
          onDone: () => setState("idle"),
          onError: (err) => {
            console.warn("[Voice] Native TTS error:", err);
            setState("idle");
          },
        });
      }
    } catch (err) {
      console.error("[Voice] TTS error:", err);
      setState("idle");
    }
  }, [speakAloud, sessionLanguage, speechRate, speechVolume]);

  const stopSpeaking = useCallback(() => {
    try {
      if (Platform.OS === "web") {
        window.speechSynthesis.cancel();
      } else {
        Speech.stop();
      }
    } catch (err) {
      console.error("[Voice] Stop speaking error:", err);
    }
    setState("idle");
  }, []);

  const repeatLastAnswer = useCallback(() => {
    if (lastAssistantText) {
      speak(lastAssistantText);
    }
  }, [lastAssistantText, speak]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setLastAssistantText("");
    setTranscribedText("");
    setError(null);
  }, []);

  return {
    state,
    sessionLanguage,
    setSessionLanguage,
    messages,
    transcribedText,
    setTranscribedText,
    speakAloud,
    setSpeakAloud,
    speechRate,
    setSpeechRate,
    speechVolume,
    setSpeechVolume,
    isEditing,
    setIsEditing,
    error,
    setError,
    addMessage,
    startRecording,
    stopRecording,
    cancelRecording,
    speak,
    stopSpeaking,
    repeatLastAnswer,
    clearMessages,
  };
});
