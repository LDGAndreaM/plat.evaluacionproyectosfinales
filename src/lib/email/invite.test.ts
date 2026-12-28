import { describe, expect, it } from "vitest";
import { buildInvite } from "./invite";

describe("buildInvite", () => {
  it("arma el correo con enlace, código y correos", () => {
    const m = buildInvite({
      student: "María José de la Cruz",
      emails: ["maria@potros.itson.edu.mx", "maria@gmail.com"],
      teacher: "Mtra. Ana <Pérez>",
      className: "Programación Web",
      subject: "Programación Web",
      code: "AB12CD3",
      site: "https://evaluaqr.vercel.app",
    });
    expect(m.subject).toBe("Mtra. Ana <Pérez> te invitó al grupo Programación Web en EvalúaQR");
    expect(m.text).toContain("Hola María:");
    expect(m.text).toContain("https://evaluaqr.vercel.app/unirse/AB12CD3");
    expect(m.text).toContain("maria@potros.itson.edu.mx o maria@gmail.com");
    expect(m.html).toContain("Mtra. Ana &lt;Pérez&gt;");
    expect(m.html).not.toContain("(Programación Web)");
  });
});
