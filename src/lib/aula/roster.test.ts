import { describe, expect, it } from "vitest";
import { errorReport, parseRoster, ROSTER_TEMPLATE } from "./roster";
import { scheduleSummary } from "./types";

describe("parseRoster", () => {
  it("lee la plantilla sin errores", () => {
    const r = parseRoster(ROSTER_TEMPLATE);
    expect(r.missingColumns).toEqual([]);
    expect(r.unknownColumns).toEqual([]);
    expect(r.rows).toHaveLength(2);
    expect(r.rows.every((x) => x.status === "ok")).toBe(true);
    expect(r.rows[0].entry).toMatchObject({
      first_name: "Ana Sofía López García",
      last_name: "",
      student_number: "00000123456",
      email: "ana.lopez123456@potros.itson.edu.mx",
      alt_email: "ana.lopez@gmail.com",
    });
  });

  it("lee la lista de la escuela pegada desde Excel (tabuladores)", () => {
    const tsv = [
      "ID\tNombre\tCorreo personal\tCorreo institucional",
      "00000218685\tMARÍA JOSÉ DE LA CRUZ PÉREZ\tMaria@Gmail.com\tmaria.cruz218685@potros.itson.edu.mx",
      "00000218686\tLuis Soto\t\tluis.soto@potros.itson.edu.mx",
      "00000218687\tEva Ruiz\teva@hotmail.com\t",
    ].join("\n");
    const r = parseRoster(tsv);
    expect(r.missingColumns).toEqual([]);
    expect(r.rows.map((x) => x.status)).toEqual(["ok", "ok", "ok"]);
    expect(r.rows[0].entry).toMatchObject({
      first_name: "María José de la Cruz Pérez",
      student_number: "00000218685",
      email: "maria.cruz218685@potros.itson.edu.mx",
      alt_email: "maria@gmail.com",
    });
    expect(r.rows[1].entry.alt_email).toBeNull();
    // Sin correo institucional se usa el personal
    expect(r.rows[2].entry).toMatchObject({ email: "eva@hotmail.com", alt_email: null });
  });

  it("detecta repetidos y existentes también por el correo personal", () => {
    const csv = [
      "ID,Nombre,Correo personal,Correo institucional",
      "1,Ana,ana@gmail.com,ana@potros.itson.edu.mx",
      "2,Ana B,ana@gmail.com,anab@potros.itson.edu.mx",
      "3,Mar,mar@gmail.com,mar2@potros.itson.edu.mx",
    ].join("\n");
    const r = parseRoster(csv, ["mar@gmail.com"]);
    expect(r.rows.map((x) => x.status)).toEqual(["ok", "duplicate", "existing"]);
    const report = errorReport(r.rows);
    expect(report.split(/\r?\n/)[0]).toBe("Línea,ID,Nombre,Correo personal,Correo institucional,Problema");
    expect(report).toContain("ana@gmail.com,anab@potros.itson.edu.mx");
  });

  it("sigue aceptando el formato anterior (ID va a ID externo si hay matrícula)", () => {
    const r = parseRoster("Nombre,Apellidos,Correo,Matrícula,Grupo,ID\nAna,López,ana@x.mx,123,7A,X9\n");
    expect(r.missingColumns).toEqual([]);
    expect(r.rows[0].entry).toMatchObject({ first_name: "Ana", last_name: "López", student_number: "123", section: "7A", extra_id: "X9" });
  });

  it("acepta encabezados con variantes y BOM", () => {
    const r = parseRoster("﻿NOMBRE;Apellido(s);E-mail\nAna;Pérez;ANA@X.MX\n");
    expect(r.missingColumns).toEqual([]);
    expect(r.rows[0].entry.email).toBe("ana@x.mx");
  });

  it("detecta columnas faltantes", () => {
    expect(parseRoster("Nombre,Matrícula\nAna,1\n").missingColumns).toEqual(["Correo institucional"]);
    expect(parseRoster("ID,Correo institucional\n1,a@b.co\n").missingColumns).toEqual(["Nombre"]);
  });

  it("marca errores, duplicados y existentes", () => {
    const csv = [
      "Nombre,Apellidos,Correo,Matrícula",
      "Ana,Pérez,ana@x.mx,1",
      ",Soto,luis@x.mx,2",
      "Eva,Ruiz,correo-malo,3",
      "Ana B,Pérez,ANA@x.mx,4",
      "Juan,Díaz,juan@x.mx,1",
      "Mar,Gil,mar@x.mx,5",
    ].join("\n");
    const r = parseRoster(csv, ["mar@x.mx"]);
    expect(r.rows.map((x) => x.status)).toEqual(["ok", "error", "error", "duplicate", "duplicate", "existing"]);
    expect(r.rows[3].problems[0]).toContain("línea 2");
    const report = errorReport(r.rows);
    expect(report.split("\n")).toHaveLength(6);
    expect(report).toContain("Falta el nombre");
  });
});

describe("scheduleSummary", () => {
  it("agrupa días con el mismo horario", () => {
    expect(
      scheduleSummary([
        { day: "mie", start: "08:00", end: "10:00" },
        { day: "lun", start: "08:00", end: "10:00" },
        { day: "vie", start: "12:00", end: "13:00" },
      ]),
    ).toBe("Lun, Mié 08:00–10:00 · Vie 12:00–13:00");
  });
});
