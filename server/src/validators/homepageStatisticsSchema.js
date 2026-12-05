import { z } from 'zod';

const statisticValue = z.number()
  .int('Enter a whole number.')
  .min(0, 'Value cannot be negative.')
  .max(4294967295, 'Value is above the supported range.');

export const homepageStatisticsSchema = z.object({
  yearsInOperation: statisticValue,
  projectsDelivered: statisticValue,
  clientsSupported: statisticValue,
}).strict();
