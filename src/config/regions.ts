export interface SamplePoint {
    district: string;
    lat: number;
    lon: number;
  }
  
  export interface PalmRegion {
    id: string;
    name: string;
    country: 'Indonesia' | 'Malaysia';
    points: SamplePoint[];
  }
  
  export const PALM_REGIONS: PalmRegion[] = [
    {
      id: 'riau',
      name: 'Riau',
      country: 'Indonesia',
      points: [
        { district: 'Rokan Hilir', lat: 1.85, lon: 100.75 },
        { district: 'Rokan Hulu', lat: 0.90, lon: 100.45 },
        { district: 'Kampar', lat: 0.32, lon: 101.10 },
        { district: 'Siak', lat: 0.80, lon: 102.05 },
        { district: 'Pelalawan', lat: 0.25, lon: 102.15 },
        { district: 'Indragiri Hulu', lat: -0.45, lon: 102.35 },
        { district: 'Indragiri Hilir', lat: -0.35, lon: 103.10 },
        { district: 'Bengkalis', lat: 1.35, lon: 101.55 },
        { district: 'Kuantan Singingi', lat: -0.52, lon: 101.50 },
        { district: 'Dumai Hinterland', lat: 1.55, lon: 101.35 },
      ],
    },
    {
      id: 'north-sumatra',
      name: 'North Sumatra',
      country: 'Indonesia',
      points: [
        { district: 'Asahan', lat: 2.85, lon: 99.65 },
        { district: 'Labuhanbatu', lat: 2.10, lon: 100.05 },
        { district: 'South Labuhanbatu', lat: 1.80, lon: 100.15 },
        { district: 'North Labuhanbatu', lat: 2.35, lon: 99.80 },
        { district: 'Simalungun', lat: 3.05, lon: 99.15 },
        { district: 'Langkat', lat: 3.75, lon: 98.35 },
        { district: 'Deli Serdang', lat: 3.45, lon: 98.75 },
        { district: 'Batu Bara', lat: 3.20, lon: 99.45 },
        { district: 'Padang Lawas', lat: 1.25, lon: 99.85 },
        { district: 'Mandailing Natal', lat: 0.85, lon: 99.25 },
      ],
    },
    {
      id: 'south-sumatra',
      name: 'South Sumatra',
      country: 'Indonesia',
      points: [
        { district: 'Musi Banyuasin', lat: -2.45, lon: 103.85 },
        { district: 'Banyuasin', lat: -2.65, lon: 104.65 },
        { district: 'Ogan Komering Ilir', lat: -3.35, lon: 105.10 },
        { district: 'Muara Enim', lat: -3.65, lon: 103.80 },
        { district: 'Musi Rawas', lat: -3.15, lon: 103.10 },
        { district: 'Lahat', lat: -3.80, lon: 103.50 },
        { district: 'Ogan Komering Ulu', lat: -4.15, lon: 104.15 },
        { district: 'PALI', lat: -3.25, lon: 103.95 },
        { district: 'Musi Rawas Utara', lat: -2.75, lon: 102.95 },
        { district: 'Ogan Ilir', lat: -3.30, lon: 104.60 },
      ],
    },
    {
      id: 'central-kalimantan',
      name: 'Central Kalimantan',
      country: 'Indonesia',
      points: [
        { district: 'East Kotawaringin (Sampit)', lat: -2.35, lon: 112.90 },
        { district: 'West Kotawaringin', lat: -2.45, lon: 111.75 },
        { district: 'Seruyan', lat: -2.60, lon: 112.25 },
        { district: 'Katingan', lat: -2.20, lon: 113.40 },
        { district: 'Pulang Pisau', lat: -2.85, lon: 114.15 },
        { district: 'Kapuas', lat: -2.55, lon: 114.45 },
        { district: 'Lamandau', lat: -2.10, lon: 111.35 },
        { district: 'Sukamara', lat: -2.65, lon: 111.25 },
        { district: 'Gunung Mas', lat: -1.45, lon: 113.65 },
        { district: 'South Barito', lat: -1.95, lon: 114.85 },
      ],
    },
    {
      id: 'east-kalimantan',
      name: 'East Kalimantan',
      country: 'Indonesia',
      points: [
        { district: 'East Kutai (Sangatta)', lat: 0.65, lon: 117.45 },
        { district: 'Kutai Kartanegara', lat: -0.35, lon: 116.75 },
        { district: 'Paser', lat: -1.65, lon: 116.15 },
        { district: 'Berau', lat: 1.95, lon: 117.35 },
        { district: 'West Kutai', lat: -0.25, lon: 115.75 },
        { district: 'Penajam Paser Utara', lat: -1.25, lon: 116.65 },
        { district: 'Sangkulirang Belt', lat: 1.15, lon: 117.85 },
        { district: 'Muara Wahau', lat: 1.10, lon: 116.95 },
        { district: 'Samarinda Hinterland', lat: -0.55, lon: 117.10 },
        { district: 'Tenggarong Seberang', lat: -0.30, lon: 117.05 },
      ],
    },
    {
      id: 'south-kalimantan',
      name: 'South Kalimantan',
      country: 'Indonesia',
      points: [
        { district: 'Tanah Laut (Pelaihari)', lat: -3.80, lon: 114.80 },
        { district: 'Kotabaru Mainland', lat: -3.05, lon: 116.05 },
        { district: 'Tanah Bumbu (Batulicin)', lat: -3.40, lon: 115.75 },
        { district: 'Banjar', lat: -3.35, lon: 115.05 },
        { district: 'Tapin', lat: -2.95, lon: 115.10 },
        { district: 'Barito Kuala', lat: -3.10, lon: 114.65 },
        { district: 'Tabalong', lat: -2.15, lon: 115.45 },
        { district: 'Balangan', lat: -2.35, lon: 115.55 },
        { district: 'Hulu Sungai Selatan', lat: -2.75, lon: 115.25 },
        { district: 'Hulu Sungai Tengah', lat: -2.55, lon: 115.40 },
      ],
    },
    {
      id: 'sabah',
      name: 'Sabah',
      country: 'Malaysia',
      points: [
        { district: 'Sandakan', lat: 5.80, lon: 117.95 },
        { district: 'Lahad Datu', lat: 5.05, lon: 118.30 },
        { district: 'Kinabatangan', lat: 5.45, lon: 117.85 },
        { district: 'Tawau', lat: 4.35, lon: 117.90 },
        { district: 'Kunak', lat: 4.70, lon: 118.20 },
        { district: 'Semporna Mainland', lat: 4.50, lon: 118.45 },
        { district: 'Beluran', lat: 5.90, lon: 117.45 },
        { district: 'Telupid', lat: 5.60, lon: 117.10 },
        { district: 'Tongod', lat: 5.25, lon: 116.95 },
        { district: 'Keningau', lat: 5.30, lon: 116.20 },
      ],
    },
    {
      id: 'sarawak',
      name: 'Sarawak',
      country: 'Malaysia',
      points: [
        { district: 'Bintulu', lat: 3.15, lon: 113.10 },
        { district: 'Miri (Niah/Subis)', lat: 3.85, lon: 113.80 },
        { district: 'Sibu', lat: 2.30, lon: 111.90 },
        { district: 'Mukah', lat: 2.85, lon: 112.10 },
        { district: 'Sarikei', lat: 2.10, lon: 111.55 },
        { district: 'Marudi / Baram', lat: 4.10, lon: 114.25 },
        { district: 'Sri Aman', lat: 1.25, lon: 111.50 },
        { district: 'Betong', lat: 1.45, lon: 111.55 },
        { district: 'Limbang', lat: 4.65, lon: 115.00 },
        { district: 'Lawas', lat: 4.80, lon: 115.35 },
      ],
    },
    {
      id: 'peninsular-malaysia',
      name: 'Peninsular Malaysia (Johor, Pahang & Selangor)',
      country: 'Malaysia',
      points: [
        { district: 'Kluang (Johor)', lat: 2.05, lon: 103.35 },
        { district: 'Segamat (Johor)', lat: 2.50, lon: 102.85 },
        { district: 'Kota Tinggi (Johor)', lat: 1.80, lon: 103.90 },
        { district: 'Kulai / Yong Peng (Johor)', lat: 1.95, lon: 103.05 },
        { district: 'Kuantan (Pahang)', lat: 3.85, lon: 103.20 },
        { district: 'Rompin (Pahang)', lat: 2.85, lon: 103.35 },
        { district: 'Maran / Temerloh (Pahang)', lat: 3.50, lon: 102.60 },
        { district: 'Kuala Selangor (Selangor)', lat: 3.35, lon: 101.30 },
        { district: 'Sabak Bernam (Selangor)', lat: 3.75, lon: 101.00 },
        { district: 'Kuala Langat / Sepang (Selangor)', lat: 2.80, lon: 101.55 },
      ],
    },
  ];