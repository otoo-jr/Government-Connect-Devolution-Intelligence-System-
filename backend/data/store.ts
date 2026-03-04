import {
  County,
  Ward,
  Department,
  User,
  Request,
  RequestEvent,
  RevenueStats,
  Incident,
} from "../types";
import { COUNTIES } from "./counties";
import { WARDS } from "./wards";
import { DEPARTMENTS } from "./departments";

export class DataStore {
  counties: County[] = [...COUNTIES];
  wards: Ward[] = [...WARDS];
  departments: Department[] = [...DEPARTMENTS];
  users: User[] = [];
  requests: Request[] = [];
  requestEvents: RequestEvent[] = [];
  revenueStats: RevenueStats[] = [];
  incidents: Incident[] = [];

  private requestCounter = 1;

  generateCaseNumber(): string {
    const year = new Date().getFullYear();
    const num = String(this.requestCounter++).padStart(4, "0");
    return `GC-${year}-${num}`;
  }

  generateId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  seedDemoData() {
    const nairobiId = "CNT-047";
    const mombasaId = "CNT-001";
    const kisumuId = "CNT-042";

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6);

    for (let i = 0; i < 180; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      [nairobiId, mombasaId, kisumuId].forEach((countyId) => {
        this.revenueStats.push({
          id: this.generateId("REV"),
          date,
          countyId,
          source: "parking",
          amount: Math.floor(Math.random() * 500000) + 300000,
          createdAt: date,
        });

        this.revenueStats.push({
          id: this.generateId("REV"),
          date,
          countyId,
          source: "market_fees",
          amount: Math.floor(Math.random() * 300000) + 150000,
          createdAt: date,
        });

        this.revenueStats.push({
          id: this.generateId("REV"),
          date,
          countyId,
          source: "licenses",
          amount: Math.floor(Math.random() * 200000) + 100000,
          createdAt: date,
        });

        if (Math.random() > 0.7) {
          const wards = this.wards.filter((w) => w.countyId === countyId);
          const randomWard = wards[Math.floor(Math.random() * wards.length)];

          this.incidents.push({
            id: this.generateId("INC"),
            date,
            countyId,
            wardId: randomWard.id,
            type: ["security", "infrastructure", "health"][
              Math.floor(Math.random() * 3)
            ] as any,
            description: "Incident reported via system",
            severity: ["low", "medium", "high"][Math.floor(Math.random() * 3)] as any,
            source: "system",
            createdAt: date,
          });
        }
      });
    }

    console.log(`Seeded ${this.revenueStats.length} revenue records`);
    console.log(`Seeded ${this.incidents.length} incident records`);
  }
}

export const dataStore = new DataStore();

dataStore.seedDemoData();
