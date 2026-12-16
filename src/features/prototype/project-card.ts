import { z } from "zod";

export const fileLimit = 256 * 1024;
export const demoFile = {
  name: "Scenariusz-pilotażu-demo.txt",
  text: [
    "Asystent wiedzy dla zespołu wsparcia — materiał demonstracyjny",
    "Cel: odnalezienie procedury zwrotu bez ręcznego przeszukiwania bazy.",
    "1. Konsultant wpisuje pytanie o termin zwrotu.",
    "2. Asystent pokazuje fragment instrukcji i odsyła do źródła.",
    "3. Konsultant porównuje odpowiedź z instrukcją i decyduje, czy jej użyć.",
    "Obserwacja: podczas pilotażu konsultanci rzadziej kopiowali tekst ręcznie.",
    "Nie mierzono czasu obsługi.",
  ].join("\n"),
};

export const attachmentSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("demo"), privacy: z.literal("public") }).strict(),
  z
    .object({
      kind: z.literal("local"),
      privacy: z.enum(["anonymous", "public"]),
      name: z
        .string()
        .min(1)
        .max(200)
        .regex(/^[^/\\\p{C}]+\.(pdf|png)$/iu),
      data: z
        .string()
        .min(12)
        .max(4 * Math.ceil(fileLimit / 3))
        .base64(),
    })
    .strict()
    .refine((file) => {
      try {
        const bytes = atob(file.data);
        return (
          bytes.length <= fileLimit &&
          (/\.pdf$/i.test(file.name)
            ? bytes.startsWith("%PDF-")
            : bytes.startsWith("\x89PNG\r\n\x1a\n"))
        );
      } catch {
        return false;
      }
    }),
]);
export type ProjectAttachment = z.infer<typeof attachmentSchema>;

const short = z.string().trim().min(1).max(160);
const paragraph = z.string().trim().min(1).max(1500);
export const projectCardSchema = z
  .object({
    applicationId: z.string().min(1).max(100),
    title: short,
    role: short,
    team: short,
    period: short,
    problem: paragraph,
    contribution: paragraph,
    teamwork: paragraph,
    usage: paragraph,
    effect: paragraph,
    measurement: z.discriminatedUnion("measured", [
      z.object({ measured: z.literal(false) }).strict(),
      z.object({ measured: z.literal(true), method: paragraph }).strict(),
    ]),
    attachment: attachmentSchema.optional(),
  })
  .strict();
export type ProjectCard = z.infer<typeof projectCardSchema>;

export const sampleProject = {
  title: "Asystent wiedzy dla zespołu wsparcia",
  role: "AI Product Manager",
  team: "4 osoby · produkt, ML i wsparcie",
  period: "2024–2025",
  problem: "Konsultanci długo szukali odpowiedzi w rozproszonej dokumentacji.",
  contribution:
    "Zebrałam najczęstsze pytania, wybrałam scenariusze do pilotażu i ustaliłam kryteria oceny odpowiedzi.",
  teamwork:
    "Inżynierowie ML przygotowali wyszukiwanie i generowanie odpowiedzi. Zespół wsparcia uporządkował instrukcje i ocenił próbkę odpowiedzi.",
  usage:
    "W wewnętrznym pilotażu konsultanci sprawdzali źródła i sami decydowali, czy skorzystać z podpowiedzi.",
  effect:
    "Podczas obserwacji pracy zauważyłam mniej ręcznego kopiowania fragmentów instrukcji. Nie znam zmiany czasu obsługi.",
  measurement: { measured: false },
  attachment: { kind: "demo", privacy: "public" },
} satisfies Omit<ProjectCard, "applicationId">;
