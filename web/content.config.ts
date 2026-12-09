import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const maturity = z.enum(['coursework', 'practice', 'engineered', 'production']);

const evidence = z.object({
  label: z.string(),
  href: z.string(),
  maturity,
  note: z.string().optional(),
});

const modules = defineCollection({
  loader: glob({ pattern: '*.md', base: './web/content/modules' }),
  schema: z.object({
    title: z.string(),
    order: z.number().int(),
    phase: z.enum(['foundations', 'core', 'pipelines', 'cloud', 'capstone']),
    status: z.literal('completed'),
    icon: z.string(),
    summary: z.string(),
    skills: z.array(z.string()),
    tools: z.array(z.string()),
    evidence: z.array(evidence),
    capstone: z.string(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './web/content/projects' }),
  schema: z.object({
    title: z.string(),
    order: z.number().int(),
    kicker: z.array(z.string()),
    summary: z.string(),
    maturity,
    flow: z.array(z.string()),
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
    links: z.array(z.object({ label: z.string(), href: z.string() })),
    code: z.object({ file: z.string(), lang: z.string(), body: z.string() }).optional(),
  }),
});

export const collections = { modules, projects };
