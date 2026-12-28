import {
  Atom, BookOpen, Box, Brain, Briefcase, Brush, Building2, Calculator, Camera, ChartColumn, Clapperboard, Code, Compass, Cpu,
  Database, Dna, Dumbbell, Earth, Film, FlaskConical, Frame, Gamepad2, Globe, GraduationCap, Hammer, HeartPulse, Image,
  Landmark, Languages, Layers, Leaf, Library, Lightbulb, Map, Megaphone, MessagesSquare, Mic, Microscope, Monitor, Music,
  Package, Palette, PenLine, PenTool, Presentation, Printer, Rocket, Ruler, Scale, Scissors, Shapes, Shirt, Sigma,
  Smartphone, Sparkles, Star, Theater, TrendingUp, Trophy, Type, Users, Video, Wifi, Wrench, type LucideIcon,
} from "lucide-react";

export interface ClassIcon {
  key: string;
  label: string;
  Icon: LucideIcon;
  /** Palabras para el buscador. */
  tags: string;
}

export const ICON_GROUPS: { title: string; icons: ClassIcon[] }[] = [
  {
    title: "Diseño y arte",
    icons: [
      { key: "palette", label: "Paleta", Icon: Palette, tags: "color pintura arte diseño" },
      { key: "pen-tool", label: "Pluma vectorial", Icon: PenTool, tags: "ilustracion vector diseño grafico" },
      { key: "brush", label: "Pincel", Icon: Brush, tags: "pintura dibujo arte" },
      { key: "type", label: "Tipografía", Icon: Type, tags: "letras fuentes texto tipografia" },
      { key: "shapes", label: "Formas", Icon: Shapes, tags: "geometria composicion basico" },
      { key: "layers", label: "Capas", Icon: Layers, tags: "edicion digital" },
      { key: "frame", label: "Marco", Icon: Frame, tags: "layout composicion" },
      { key: "image", label: "Imagen", Icon: Image, tags: "foto ilustracion" },
      { key: "printer", label: "Impresión", Icon: Printer, tags: "imprenta produccion editorial" },
      { key: "package", label: "Empaque", Icon: Package, tags: "packaging envase" },
      { key: "shirt", label: "Moda", Icon: Shirt, tags: "textil ropa" },
      { key: "scissors", label: "Tijeras", Icon: Scissors, tags: "taller manual corte" },
      { key: "sparkles", label: "Creatividad", Icon: Sparkles, tags: "ideas brillo" },
    ],
  },
  {
    title: "Medios y comunicación",
    icons: [
      { key: "camera", label: "Cámara", Icon: Camera, tags: "fotografia foto" },
      { key: "video", label: "Video", Icon: Video, tags: "grabacion audiovisual" },
      { key: "film", label: "Cine", Icon: Film, tags: "pelicula audiovisual" },
      { key: "clapperboard", label: "Claqueta", Icon: Clapperboard, tags: "produccion cine animacion" },
      { key: "megaphone", label: "Publicidad", Icon: Megaphone, tags: "marketing mercadotecnia campaña" },
      { key: "mic", label: "Micrófono", Icon: Mic, tags: "radio podcast audio" },
      { key: "music", label: "Música", Icon: Music, tags: "sonido audio" },
      { key: "theater", label: "Teatro", Icon: Theater, tags: "artes escenicas" },
      { key: "presentation", label: "Presentación", Icon: Presentation, tags: "exposicion seminario" },
      { key: "messages", label: "Comunicación", Icon: MessagesSquare, tags: "dialogo chat" },
    ],
  },
  {
    title: "Tecnología",
    icons: [
      { key: "code", label: "Programación", Icon: Code, tags: "codigo web desarrollo" },
      { key: "monitor", label: "Computadora", Icon: Monitor, tags: "pantalla digital web" },
      { key: "smartphone", label: "Móvil", Icon: Smartphone, tags: "app celular ux ui" },
      { key: "cpu", label: "Hardware", Icon: Cpu, tags: "electronica procesador" },
      { key: "database", label: "Base de datos", Icon: Database, tags: "datos sql" },
      { key: "globe", label: "Web", Icon: Globe, tags: "internet sitio" },
      { key: "wifi", label: "Redes", Icon: Wifi, tags: "internet conexion" },
      { key: "gamepad", label: "Videojuegos", Icon: Gamepad2, tags: "juegos interactivo" },
      { key: "box", label: "3D", Icon: Box, tags: "modelado tres dimensiones" },
    ],
  },
  {
    title: "Ciencias y matemáticas",
    icons: [
      { key: "calculator", label: "Calculadora", Icon: Calculator, tags: "matematicas numeros" },
      { key: "sigma", label: "Sigma", Icon: Sigma, tags: "matematicas estadistica calculo" },
      { key: "ruler", label: "Regla", Icon: Ruler, tags: "geometria dibujo tecnico medidas" },
      { key: "flask", label: "Laboratorio", Icon: FlaskConical, tags: "quimica ciencia" },
      { key: "atom", label: "Átomo", Icon: Atom, tags: "fisica ciencia" },
      { key: "dna", label: "ADN", Icon: Dna, tags: "biologia genetica" },
      { key: "microscope", label: "Microscopio", Icon: Microscope, tags: "biologia ciencia investigacion" },
      { key: "leaf", label: "Ecología", Icon: Leaf, tags: "medio ambiente sustentable" },
      { key: "earth", label: "Planeta", Icon: Earth, tags: "geografia mundo" },
    ],
  },
  {
    title: "Humanidades y negocios",
    icons: [
      { key: "book", label: "Libro", Icon: BookOpen, tags: "lectura literatura" },
      { key: "library", label: "Biblioteca", Icon: Library, tags: "investigacion libros" },
      { key: "pen-line", label: "Redacción", Icon: PenLine, tags: "escritura ensayo español" },
      { key: "languages", label: "Idiomas", Icon: Languages, tags: "ingles lenguas" },
      { key: "landmark", label: "Historia", Icon: Landmark, tags: "cultura sociedad museo" },
      { key: "scale", label: "Derecho", Icon: Scale, tags: "etica leyes" },
      { key: "briefcase", label: "Negocios", Icon: Briefcase, tags: "emprendimiento administracion" },
      { key: "chart", label: "Gráfica", Icon: ChartColumn, tags: "estadistica datos" },
      { key: "trending", label: "Mercados", Icon: TrendingUp, tags: "economia finanzas ventas" },
      { key: "users", label: "Equipo", Icon: Users, tags: "grupo social trabajo" },
      { key: "brain", label: "Psicología", Icon: Brain, tags: "mente pensamiento" },
      { key: "map", label: "Mapa", Icon: Map, tags: "geografia viajes" },
      { key: "compass", label: "Brújula", Icon: Compass, tags: "orientacion tutoria" },
    ],
  },
  {
    title: "Otros",
    icons: [
      { key: "building", label: "Arquitectura", Icon: Building2, tags: "edificio espacios interiores" },
      { key: "hammer", label: "Taller", Icon: Hammer, tags: "construccion maquetas" },
      { key: "wrench", label: "Herramientas", Icon: Wrench, tags: "mantenimiento tecnico" },
      { key: "heart-pulse", label: "Salud", Icon: HeartPulse, tags: "medicina enfermeria" },
      { key: "dumbbell", label: "Deporte", Icon: Dumbbell, tags: "educacion fisica" },
      { key: "trophy", label: "Trofeo", Icon: Trophy, tags: "concurso competencia" },
      { key: "lightbulb", label: "Idea", Icon: Lightbulb, tags: "innovacion proyecto" },
      { key: "rocket", label: "Proyecto", Icon: Rocket, tags: "lanzamiento emprender" },
      { key: "star", label: "Estrella", Icon: Star, tags: "favorito" },
      { key: "graduation", label: "Graduación", Icon: GraduationCap, tags: "titulacion escuela" },
    ],
  },
];

export const CLASS_ICONS: Record<string, ClassIcon> = Object.fromEntries(ICON_GROUPS.flatMap((g) => g.icons.map((i) => [i.key, i])));

/** Carpeta pública de las fotos de los grupos. */
export const CLASS_IMAGES_BUCKET = "class-images";
