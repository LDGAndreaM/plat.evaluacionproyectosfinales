import { describe, expect, it } from "vitest";
import { courseWorkDueAt, isTurnedIn, toImportedWork, toSyncRows } from "./map";

describe("classroom map", () => {
  it("fecha de entrega en UTC; sin hora es fin del día", () => {
    expect(courseWorkDueAt({ dueDate: { year: 2027, month: 2, day: 3 }, dueTime: { hours: 6, minutes: 59 } })).toBe("2027-02-03T06:59:00.000Z");
    expect(courseWorkDueAt({ dueDate: { year: 2027, month: 2, day: 3 } })).toBe("2027-02-03T23:59:00.000Z");
    expect(courseWorkDueAt({ dueDate: { year: 2027, month: 2, day: 3 }, dueTime: { hours: 0 } })).toBe("2027-02-03T00:00:00.000Z");
    expect(courseWorkDueAt({})).toBeNull();
  });

  it("importa tarea con puntos y enlace válidos", () => {
    const w = toImportedWork({ id: "1", title: "Cartel", description: "  Hazlo  ", maxPoints: 0, alternateLink: "https://classroom.google.com/c/x/a/y" });
    expect(w).toMatchObject({ title: "Cartel", description: "Hazlo", maxPoints: null, url: "https://classroom.google.com/c/x/a/y" });
    expect(toImportedWork({ id: "2", title: "", alternateLink: "https://evil.com" }).url).toBeNull();
  });

  it("entregado, devuelto y retirado", () => {
    expect(isTurnedIn({ id: "a", userId: "u", state: "TURNED_IN" })).toBe(true);
    expect(isTurnedIn({ id: "a", userId: "u", state: "RETURNED", submissionHistory: [{ stateHistory: { state: "TURNED_IN" } }] })).toBe(true);
    expect(isTurnedIn({ id: "a", userId: "u", state: "RETURNED" })).toBe(false);
    expect(isTurnedIn({ id: "a", userId: "u", state: "RECLAIMED_BY_STUDENT" })).toBe(false);
  });

  it("une con correos y toma adjuntos https", () => {
    const rows = toSyncRows(
      [
        {
          id: "s1",
          userId: "u1",
          state: "TURNED_IN",
          late: true,
          updateTime: "2027-01-01T00:00:00Z",
          submissionHistory: [
            { stateHistory: { state: "TURNED_IN", stateTimestamp: "2027-01-02T10:00:00Z" } },
            { stateHistory: { state: "TURNED_IN", stateTimestamp: "2027-01-03T10:00:00Z" } },
          ],
          assignmentSubmission: {
            attachments: [
              { driveFile: { title: "cartel.pdf", alternateLink: "https://drive.google.com/file/d/1" } },
              { link: { url: "http://inseguro.com" } },
              { youTubeVideo: { alternateLink: "https://youtu.be/x" } },
            ],
          },
        },
        { id: "s2", userId: "u2", state: "CREATED" },
        { id: "s3", userId: "sin-correo", state: "TURNED_IN" },
      ],
      [
        { userId: "u1", profile: { emailAddress: "Ana@Potros.itson.edu.mx", name: { fullName: "Ana" } } },
        { userId: "u2", profile: { emailAddress: "beto@potros.itson.edu.mx" } },
      ],
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ email: "ana@potros.itson.edu.mx", turned_in: true, late: true, submitted_at: "2027-01-03T10:00:00Z" });
    expect(rows[0].attachments.map((a) => a.type)).toEqual(["drive", "youtube"]);
    expect(rows[1]).toMatchObject({ turned_in: false, submitted_at: null });
  });
});
