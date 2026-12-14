export const site = {
  name: "Nova Pádel",
  city: "Quetzaltenango",
  address: "Cantón Barrios, salida Xela",
  country: "Guatemala",
  phone: "3849 8844",
  phoneHref: "tel:+50238498844",
  instagram: "https://www.instagram.com/novapadel.gt/",
  waze: "https://ul.waze.com/ul?place=ChIJX7v_jZ-ZjoURhrAGSap3c8A&ll=14.87120270%2C-91.52831630&navigate=yes&utm_source=novapadel_web",
} as const;

export type FacilitySlide = {
  category: string;
  title: string;
  description: string;
  image: string | null;
  alt: string;
  variant: "padel" | "pickleball" | "community";
};

// Replace illustration entries with approved local photos in /public/instalaciones.
export const facilitySlides: FacilitySlide[] = [
  { category: "Pádel", title: "El partido es solo el comienzo.", description: "La emoción de cada punto. El gusto de compartir la cancha.", image: null, alt: "Ilustración conceptual de una cancha de pádel", variant: "padel" },
  { category: "Pickleball", title: "Encuentra otra forma de jugar.", description: "Un nuevo ritmo para disfrutar el deporte y encontrarte con los tuyos.", image: null, alt: "Ilustración conceptual de una cancha de pickleball", variant: "pickleball" },
  { category: "Comunidad Nova", title: "Tu gente también está aquí.", description: "Más que un marcador: momentos que se comparten dentro y fuera de la cancha.", image: null, alt: "Composición conceptual de la comunidad Nova", variant: "community" },
];
