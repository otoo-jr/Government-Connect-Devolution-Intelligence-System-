import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../create-context";
import { dataStore } from "../../data/store";

export const countiesRouter = createTRPCRouter({
  list: publicProcedure.query(() => {
    return dataStore.counties;
  }),

  getById: publicProcedure.input(z.object({ id: z.string() })).query(({ input }) => {
    const county = dataStore.counties.find((c) => c.id === input.id);
    if (!county) {
      throw new Error("County not found");
    }
    return county;
  }),

  getWards: publicProcedure.input(z.object({ countyId: z.string() })).query(({ input }) => {
    return dataStore.wards.filter((w) => w.countyId === input.countyId);
  }),

  getDepartments: publicProcedure
    .input(z.object({ countyId: z.string() }))
    .query(({ input }) => {
      return dataStore.departments.filter((d) => d.countyId === input.countyId);
    }),
});
