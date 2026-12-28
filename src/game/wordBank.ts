import type { Category, WordEntry } from './types';

/**
 * Normalizes Spanish words for grid placement: removes accents/diaeresis
 * while preserving the letter Ñ and stripping spaces/hyphens.
 */
export function normalizeSpanishWord(word: string): string {
  return word
    .toUpperCase()
    .replaceAll('Á', 'A')
    .replaceAll('É', 'E')
    .replaceAll('Í', 'I')
    .replaceAll('Ó', 'O')
    .replaceAll('Ú', 'U')
    .replaceAll('Ü', 'U')
    .replace(/[^A-ZÑ]/g, '');
}

function buildWords(displayList: string[]): WordEntry[] {
  const seen = new Set<string>();
  const entries: WordEntry[] = [];
  for (const display of displayList) {
    const cleanDisplay = display.trim().toUpperCase();
    const normalized = normalizeSpanishWord(cleanDisplay);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    entries.push({ display: cleanDisplay, normalized });
  }
  return entries;
}

export const CATEGORIES: Category[] = [
  {
    id: 'animales',
    name: 'Animales',
    emoji: '🦊',
    color: '#D96B43',
    softColor: '#FCEBE4',
    description: 'Fauna salvaje y marina',
    words: buildWords([
      'León',
      'Tigre',
      'Jaguar',
      'Zorro',
      'Lobo',
      'Oso',
      'Águila',
      'Delfín',
      'Ballena',
      'Tiburón',
      'Pulpo',
      'Koala',
      'Panda',
      'Jirafa',
      'Cebra',
      'Camello',
      'Conejo',
      'Tortuga',
      'Pingüino',
      'Flamenco',
      'Colibrí',
      'Tucán',
      'Caimán',
      'Araña',
      'Nutria',
      'Mapache',
    ]),
  },
  {
    id: 'comida',
    name: 'Comida',
    emoji: '🍜',
    color: '#C88D20',
    softColor: '#FDF3DD',
    description: 'Platos, frutas y sabores',
    words: buildWords([
      'Arepa',
      'Taco',
      'Paella',
      'Ceviche',
      'Pizza',
      'Pasta',
      'Sushi',
      'Ramen',
      'Tamal',
      'Empanada',
      'Churro',
      'Mango',
      'Fresa',
      'Piña',
      'Sandía',
      'Melón',
      'Papaya',
      'Naranja',
      'Limón',
      'Queso',
      'Cacao',
      'Canela',
      'Avellana',
      'Sopa',
      'Burrito',
    ]),
  },
  {
    id: 'paises',
    name: 'Países',
    emoji: '🌎',
    color: '#1E6B64',
    softColor: '#E2F1EE',
    description: 'Geografía alrededor del mundo',
    words: buildWords([
      'Colombia',
      'México',
      'España',
      'Perú',
      'Chile',
      'Brasil',
      'Ecuador',
      'Uruguay',
      'Panamá',
      'Cuba',
      'Bolivia',
      'Francia',
      'Italia',
      'Japón',
      'China',
      'India',
      'Egipto',
      'Canadá',
      'Grecia',
      'Suecia',
      'Noruega',
      'Irlanda',
      'Kenia',
      'Corea',
      'Portugal',
    ]),
  },
  {
    id: 'deportes',
    name: 'Deportes',
    emoji: '⚽',
    color: '#2F6FBF',
    softColor: '#E7F0FC',
    description: 'Cancha, pista y aventura',
    words: buildWords([
      'Fútbol',
      'Tenis',
      'Béisbol',
      'Ciclismo',
      'Natación',
      'Boxeo',
      'Surf',
      'Golf',
      'Vóley',
      'Karate',
      'Judo',
      'Esquí',
      'Remo',
      'Rugby',
      'Hockey',
      'Escalada',
      'Ajedrez',
      'Arquero',
      'Medalla',
      'Estadio',
      'Trofeo',
      'Carrera',
      'Saque',
      'Portero',
    ]),
  },
  {
    id: 'tecnologia',
    name: 'Tecnología',
    emoji: '💡',
    color: '#6D4AC7',
    softColor: '#EFEAFA',
    description: 'Código, redes e ingenio',
    words: buildWords([
      'Código',
      'Nube',
      'Datos',
      'Robot',
      'Sensor',
      'Pixel',
      'Chip',
      'Wifi',
      'Correo',
      'Pantalla',
      'Teclado',
      'Batería',
      'Cámara',
      'Archivo',
      'Carpeta',
      'Servidor',
      'Red',
      'Enlace',
      'Señal',
      'Motor',
      'Memoria',
      'Console',
      'Script',
      'Antena',
    ]),
  },
  {
    id: 'naturaleza',
    name: 'Naturaleza',
    emoji: '🌿',
    color: '#238252',
    softColor: '#E4F5EC',
    description: 'Paisajes, clima y tierra',
    words: buildWords([
      'Montaña',
      'Bosque',
      'Selva',
      'Río',
      'Lago',
      'Océano',
      'Playa',
      'Isla',
      'Desierto',
      'Volcán',
      'Nube',
      'Lluvia',
      'Trueno',
      'Viento',
      'Brisa',
      'Nieve',
      'Glaciar',
      'Cascada',
      'Pradera',
      'Valle',
      'Cueva',
      'Arrecife',
      'Palmera',
      'Orquídea',
      'Bambú',
    ]),
  },
];

// Clean up any unintended English loanword typo
CATEGORIES.forEach((cat) => {
  cat.words = cat.words.map((w) =>
    w.normalized === 'CONSOLE'
      ? { display: 'CONSOLA', normalized: 'CONSOLA' }
      : w
  );
});

export function getCategoryById(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
