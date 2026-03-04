import { Department } from "../types";

const DEPARTMENT_TEMPLATES = [
  {
    name: "Revenue",
    code: "REV",
    description: "Handles parking fees, market fees, business licenses, and permits",
  },
  {
    name: "Environment",
    code: "ENV",
    description: "Manages garbage collection, waste management, and environmental issues",
  },
  {
    name: "Public Works / Roads",
    code: "PWR",
    description: "Handles road maintenance, street lighting, and infrastructure",
  },
  {
    name: "Water & Sanitation",
    code: "WTS",
    description: "Manages water supply, sewerage, and sanitation services",
  },
  {
    name: "Health",
    code: "HLT",
    description: "Provides healthcare services and manages health facilities",
  },
  {
    name: "Education & Social Services",
    code: "EDU",
    description: "Handles bursaries, scholarships, and social welfare programs",
  },
  {
    name: "Security / Inspectorate",
    code: "SEC",
    description: "Manages county security, enforcement, and inspectorate services",
  },
  {
    name: "Disaster Management",
    code: "DST",
    description: "Handles emergency response, fire services, and disaster preparedness",
  },
  {
    name: "Helpdesk / System",
    code: "HLP",
    description: "General information, case tracking, and system support",
  },
];

export const DEPARTMENTS: Department[] = [];

const COUNTY_IDS = Array.from({ length: 47 }, (_, i) => `CNT-${String(i + 1).padStart(3, "0")}`);

COUNTY_IDS.forEach((countyId) => {
  DEPARTMENT_TEMPLATES.forEach((template, index) => {
    DEPARTMENTS.push({
      id: `${countyId}-DEPT-${String(index + 1).padStart(3, "0")}`,
      countyId,
      name: template.name,
      code: template.code,
      description: template.description,
    });
  });
});
