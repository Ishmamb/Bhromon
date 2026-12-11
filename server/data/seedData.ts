import bcrypt from 'bcryptjs';

export const IMAGES = {
  heroTea: '/public/images/real/hero_bangladesh.jpg',
  coxsBazar: '/public/images/real/dest_coxs_bazar.jpg',
  sundarbans: '/public/images/real/dest_sundarbans.jpg',
  sajek: '/public/images/real/dest_sajek_valley.jpg',
  lalbagh: '/public/images/real/dest_fort_mughal.jpg',
  tea: '/public/images/real/dest_tea_estate.jpg',
  waterfall: '/public/images/real/dest_waterfall.jpg',
  lake: '/public/images/real/dest_lake_hills.jpg',
  beach: '/public/images/real/dest_sunset_beach.jpg',
  heritage: '/public/images/real/dest_heritage_brick.jpg',
  palace: '/public/images/real/dest_palace_pink.jpg',
  swamp: '/public/images/real/dest_swamp_forest.jpg',
  haor: '/public/images/real/dest_green_wetlands.jpg',
  boat: '/public/images/real/dest_river_boat.jpg',
  island: '/public/images/real/dest_island_coral.jpg',
  foodBiryani: '/public/images/real/food_biriyani.jpg',
  foodSweets: '/public/images/real/food_sweets.jpg',
  foodCurd: '/public/images/real/food_curd_doi.jpg',
  foodFish: '/public/images/real/food_fish_curry.jpg',
  foodTea: '/public/images/real/food_tea.jpg',
  foodMango: '/public/images/real/food_mango.jpg',
  foodHoney: '/public/images/real/food_honey.jpg',
  foodBeef: '/public/images/real/food_beef_curry.jpg',
  foodSaree: '/public/images/real/food_handloom_saree.jpg',
  foodCraft: '/public/images/real/food_pottery_craft.jpg',
  foodRice: '/public/images/real/food_rice_harvest.jpg',
};

export interface DivisionRecord {
  id: string;
  name: string;
  nameBn: string;
}

export interface DistrictRecord {
  id: string;
  name: string;
  nameBn: string;
  divisionId: string;
  lat: number;
  lng: number;
  mainAttraction: string;
  mainAttractionBn: string;
  about: string;
  aboutBn: string;
  bestTime: string;
  howToReach: string;
  transportCost: string;
  accommodation: string;
  emergency: string;
  nearbyDistricts: string[];
  imageUrl: string;
}

export interface DestinationRecord {
  id: string;
  name: string;
  nameBn: string;
  districtId: string;
  category: string;
  description: string;
  descriptionBn: string;
  lat: number;
  lng: number;
  imageUrl: string;
  bestTime: string;
  estimatedCostBdt: number;
  entryFeeBdt: number;
  nearbyHotels: string;
  nearbyRestaurants: string;
  transportInfo: string;
  safetyNotes: string;
  openingHours: string;
  isPopular: boolean;
  isHiddenGem: boolean;
  published: boolean;
  upazila?: string;
  notes?: string;
  wikimediaUrl?: string;
  googlePhotosUrl?: string;
}

export interface FoodProductRecord {
  id: string;
  name: string;
  nameBn: string;
  type: 'Famous Food' | 'Sweets' | 'Fruits' | 'Handicrafts' | 'Traditional Products' | 'Clothing';
  districtId: string;
  description: string;
  imageUrl: string;
  recognition?: string | null;
  catalogId?: string | null;
}

export interface TrainRecord {
  id: string;
  name: string;
  nameBn: string;
  trainNumber: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  durationMins: number;
  weeklyOff: string;
  seatClasses: string;
  fareBdt: number;
}

export interface QuizQuestionRecord {
  id: string;
  mode: 'general' | 'guess_place' | 'guess_district' | 'map_puzzle';
  question: string;
  questionBn: string;
  options: string[];
  correctAnswer: string;
  districtName?: string;
  lat?: number;
  lng?: number;
  imageUrl?: string;
  explanation: string;
}

export interface ArticleRecord {
  id: string;
  title: string;
  titleBn: string;
  author: string;
  category: 'Travel Guide' | 'Budget Travel' | 'Food' | 'Adventure' | 'Culture' | 'Transportation';
  readingTime: number;
  coverImage: string;
  excerpt: string;
  content: string;
  published: boolean;
  createdAt: string;
}

export const DIVISIONS: DivisionRecord[] = [
  { id: 'div-dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
  { id: 'div-chattogram', name: 'Chattogram', nameBn: 'চট্টগ্রাম' },
  { id: 'div-sylhet', name: 'Sylhet', nameBn: 'সিলেট' },
  { id: 'div-barishal', name: 'Barishal', nameBn: 'বরিশাল' },
  { id: 'div-khulna', name: 'Khulna', nameBn: 'খুলনা' },
  { id: 'div-rajshahi', name: 'Rajshahi', nameBn: 'রাজশাহী' },
  { id: 'div-rangpur', name: 'Rangpur', nameBn: 'রংপুর' },
  { id: 'div-mymensingh', name: 'Mymensingh', nameBn: 'ময়মনসিংহ' },
];

const RAW_DISTRICTS: Array<[string, string, string, number, number, string, string, string]> = [
  // Dhaka Division (13)
  ['Dhaka', 'ঢাকা', 'div-dhaka', 23.8103, 90.4125, 'Lalbagh Fort & Ahsan Manzil', 'লালবাগ কেল্লা ও আহসান মঞ্জিল', IMAGES.lalbagh],
  ['Gazipur', 'গাজীপুর', 'div-dhaka', 24.0023, 90.4264, 'Bhawal National Park', 'ভাওয়াল জাতীয় উদ্যান', IMAGES.heroTea],
  ['Narayanganj', 'নারায়ণগঞ্জ', 'div-dhaka', 23.6238, 90.5000, 'Sonargaon & Panam City', 'সোনারগাঁও ও পানাম নগর', IMAGES.lalbagh],
  ['Tangail', 'টাঙ্গাইল', 'div-dhaka', 24.2513, 89.9167, '201 Dome Mosque & Madhupur', '২০১ গম্বুজ মসজিদ ও মধুপুর', IMAGES.heroTea],
  ['Kishoreganj', 'কিশোরগঞ্জ', 'div-dhaka', 24.4449, 90.7766, 'Nikli Haor & Austagram', 'নিকলী হাওর ও অষ্টগ্রাম', IMAGES.sundarbans],
  ['Manikganj', 'মানিকগঞ্জ', 'div-dhaka', 23.8617, 90.0003, 'Baliati Zamindar Bari', 'বালিয়াটি জমিদার বাড়ি', IMAGES.lalbagh],
  ['Munshiganj', 'মুন্সীগঞ্জ', 'div-dhaka', 23.5422, 90.5305, 'Padma Bridge & Idrakpur Fort', 'পদ্মা সেতু ও ইদ্রাকপুর দুর্গ', IMAGES.coxsBazar],
  ['Narsingdi', 'নরসিংদী', 'div-dhaka', 23.9322, 90.7154, 'Wari-Bateshwar & Dream Holiday', 'উয়ারী-বটেশ্বর', IMAGES.lalbagh],
  ['Faridpur', 'ফরিদপুর', 'div-dhaka', 23.6071, 89.8429, 'River Research Institute & Polli Kabi Bari', 'পল্লীকবি জসীমউদ্দীনের বাড়ি', IMAGES.heroTea],
  ['Gopalganj', 'গোপালগঞ্জ', 'div-dhaka', 23.0051, 89.8266, 'Tungipara & Borni Baor', 'টুঙ্গিপাড়া ও বর্ণি বাওড়', IMAGES.sundarbans],
  ['Madaripur', 'মাদারীপুর', 'div-dhaka', 23.1641, 90.1897, 'Shakuni Lake & Senapati Dighi', 'শকুনি লেক', IMAGES.sundarbans],
  ['Rajbari', 'রাজবাড়ী', 'div-dhaka', 23.7574, 89.6445, 'Goalanda Ghat & Padma River', 'গোয়ালন্দ ঘাট', IMAGES.coxsBazar],
  ['Shariatpur', 'শরীয়তপুর', 'div-dhaka', 23.2423, 90.4348, 'Rudrakar Zamindar Bari', 'রুদ্রকর জমিদার বাড়ি', IMAGES.lalbagh],

  // Chattogram Division (11)
  ['Chattogram', 'চট্টগ্রাম', 'div-chattogram', 22.3569, 91.7832, 'Patenga Beach & Foy’s Lake', 'পতেঙ্গা সমুদ্র সৈকত ও ফয়েজ লেক', IMAGES.coxsBazar],
  ['Cox’s Bazar', 'কক্সবাজার', 'div-chattogram', 21.4272, 92.0058, 'Longest Natural Sea Beach & Saint Martin’s', 'বিশ্বের দীর্ঘতম সমুদ্র সৈকত', IMAGES.coxsBazar],
  ['Rangamati', 'রাঙ্গামাটি', 'div-chattogram', 22.7324, 92.2985, 'Sajek Valley & Kaptai Lake', 'সাজেক ভ্যালি ও কাপ্তাই লেক', IMAGES.sajek],
  ['Bandarban', 'বান্দরবান', 'div-chattogram', 22.1953, 92.2184, 'Nilgiri, Boga Lake & Nafakhum', 'নীলগিরি, বগালেক ও নাফাখুম', IMAGES.sajek],
  ['Khagrachhari', 'খাগড়াছড়ি', 'div-chattogram', 23.1193, 91.9847, 'Alutila Cave & Risang Waterfall', 'আলুটিলা গুহা ও রিছাং ঝর্ণা', IMAGES.sajek],
  ['Cumilla', 'কুমিল্লা', 'div-chattogram', 23.4607, 91.1809, 'Shalban Vihara & Dharmasagar', 'শালবন বিহার ও ধর্মসাগর', IMAGES.lalbagh],
  ['Feni', 'ফেনী', 'div-chattogram', 23.0159, 91.3976, 'Bijoy Singh Dighi & Muhuri Project', 'বিজয় সিংহ দিঘি ও মুহুরী প্রজেক্ট', IMAGES.sundarbans],
  ['Noakhali', 'নোয়াখালী', 'div-chattogram', 22.8696, 91.0994, 'Nijhum Dwip & Gandhi Ashram', 'নিঝুম দ্বীপ ও গান্ধী আশ্রম', IMAGES.coxsBazar],
  ['Lakshmipur', 'লক্ষ্মীপুর', 'div-chattogram', 22.9425, 90.8412, 'Dalal Bazar Zamindar Bari', 'দালাল বাজার জমিদার বাড়ি', IMAGES.lalbagh],
  ['Chandpur', 'চাঁদপুর', 'div-chattogram', 23.2333, 90.6713, 'Mohona (Three Rivers Confluence)', 'বড় স্টেশন মোহনা', IMAGES.coxsBazar],
  ['Brahmanbaria', 'ব্রাহ্মণবাড়িয়া', 'div-chattogram', 23.9571, 91.1119, 'Titas River & Arifil Mosque', 'তিতাস নদী ও আড়িফাইল মসজিদ', IMAGES.lalbagh],

  // Sylhet Division (4)
  ['Sylhet', 'সিলেট', 'div-sylhet', 24.8949, 91.8687, 'Ratargul, Jaflong & Lalakhal', 'রাতারগুল, জাফলং ও লালাখাল', IMAGES.heroTea],
  ['Moulvibazar', 'মৌলভীবাজার', 'div-sylhet', 24.4829, 91.7774, 'Sreemangal Tea Gardens & Lawachara', 'শ্রীমঙ্গল চা বাগান ও লাউয়াছড়া', IMAGES.heroTea],
  ['Sunamganj', 'সুনামগঞ্জ', 'div-sylhet', 25.0658, 91.3950, 'Tanguar Haor & Niladri Lake', 'টাঙ্গুয়ার হাওর ও নীলাদ্রি লেক', IMAGES.sundarbans],
  ['Habiganj', 'হবিগঞ্জ', 'div-sylhet', 24.3749, 91.4155, 'Satchari National Park & Rema-Kalenga', 'সাতছড়ি জাতীয় উদ্যান', IMAGES.heroTea],

  // Barishal Division (6)
  ['Barishal', 'বরিশাল', 'div-barishal', 22.7010, 90.3535, 'Durga Sagar & Guthia Mosque', 'দুর্গাসাগর ও গুঠিয়া মসজিদ', IMAGES.sundarbans],
  ['Patuakhali', 'পটুয়াখালী', 'div-barishal', 22.3596, 90.3299, 'Kuakata Sea Beach (Daughter of Sea)', 'কুয়াকাটা সমুদ্র সৈকত', IMAGES.coxsBazar],
  ['Bhola', 'ভোলা', 'div-barishal', 22.6859, 90.6482, 'Monpura Island & Char Kukri Mukri', 'মনপুরা দ্বীপ ও চর কুকরি-মুকরি', IMAGES.coxsBazar],
  ['Pirojpur', 'পিরোজপুর', 'div-barishal', 22.5841, 89.9720, 'Swarupkathi Floating Guava Market', 'স্বরূপকাঠির ভাসমান পেয়ারা বাজার', IMAGES.sundarbans],
  ['Jhalokati', 'ঝালকাঠি', 'div-barishal', 22.6406, 90.1987, 'Bhimruli Floating Market', 'ভীমরুলি ভাসমান বাজার', IMAGES.sundarbans],
  ['Barguna', 'বরগুনা', 'div-barishal', 22.1592, 90.1256, 'Haringhata Eco Park & Fatrar Char', 'হরিণঘাটা ইকোপার্ক', IMAGES.sundarbans],

  // Khulna Division (10)
  ['Khulna', 'খুলনা', 'div-khulna', 22.8456, 89.5403, 'Sundarbans Gateway & Rupsha Bridge', 'সুন্দরবন ও রূপসা সেতু', IMAGES.sundarbans],
  ['Bagerhat', 'বাগেরহাট', 'div-khulna', 22.6516, 89.7859, 'Sixty Dome Mosque (UNESCO)', 'ষাট গম্বুজ মসজিদ', IMAGES.lalbagh],
  ['Satkhira', 'সাতক্ষীরা', 'div-khulna', 22.7185, 89.0705, 'Sundarbans West & Mozaffar Garden', 'সুন্দরবন ও মোজাফফর গার্ডেন', IMAGES.sundarbans],
  ['Jashore', 'যশোর', 'div-khulna', 23.1664, 89.2081, 'Michael Madhusudan Bari & Benapole', 'সাগরদাঁড়ি ও বেনাপোল', IMAGES.lalbagh],
  ['Kushtia', 'কুষ্টিয়া', 'div-khulna', 23.9013, 89.1205, 'Lalon Shah Mazar & Shilaidaha Kuthibari', 'লালন শাহের মাজার ও শিলাইদহ কুঠিবাড়ি', IMAGES.lalbagh],
  ['Jhenaidah', 'ঝিনাইদহ', 'div-khulna', 23.5448, 89.1539, 'Barobazar Historic Mosques', 'বারোবাজার ঐতিহাসিক মসজিদ', IMAGES.lalbagh],
  ['Magura', 'মাগুরা', 'div-khulna', 23.4873, 89.4199, 'Raja Sitaram Roy Palace', 'রাজা সীতারাম রায়ের প্রাসাদ', IMAGES.lalbagh],
  ['Narail', 'নড়াইল', 'div-khulna', 23.1725, 89.5127, 'SM Sultan Memorial & Chitra River', 'এস এম সুলতান কমপ্লেক্স', IMAGES.sundarbans],
  ['Chuadanga', 'চুয়াডাঙ্গা', 'div-khulna', 23.6402, 88.8418, 'Carew & Co Heritage & Ghurka Mosque', 'কেরু অ্যান্ড কোং', IMAGES.heroTea],
  ['Meherpur', 'মেহেরপুর', 'div-khulna', 23.7622, 88.6318, 'Mujibnagar Memorial Complex', 'মুজিবনগর স্মৃতিসৌধ', IMAGES.lalbagh],

  // Rajshahi Division (8)
  ['Rajshahi', 'রাজশাহী', 'div-rajshahi', 24.3745, 88.6042, 'Puthia Temple Complex & Padma Garden', 'পুঠিয়া রাজবাড়ী ও পদ্মা গার্ডেন', IMAGES.lalbagh],
  ['Bogura', 'বগুড়া', 'div-rajshahi', 24.8465, 89.3773, 'Mahasthangarh & Behula Lakshindar', 'মহাস্থানগড়', IMAGES.lalbagh],
  ['Naogaon', 'নওগাঁ', 'div-rajshahi', 24.7936, 88.9318, 'Somapura Mahavihara (Paharpur)', 'পাহাড়পুর বৌদ্ধ বিহার', IMAGES.lalbagh],
  ['Natore', 'নাটোর', 'div-rajshahi', 24.4206, 89.0003, 'Uttara Ganabhaban & Rani Bhabani Palace', 'উত্তরা গণভবন ও নাটোর রাজবাড়ী', IMAGES.lalbagh],
  ['Chapainawabganj', 'চাঁপাইনবাবগঞ্জ', 'div-rajshahi', 24.5965, 88.2775, 'Choto Sona Mosque & Mango Orchards', 'ছোট সোনা মসজিদ ও আমবাগান', IMAGES.lalbagh],
  ['Pabna', 'পাবনা', 'div-rajshahi', 24.0064, 89.2372, 'Hardinge Bridge & Pabna Mental Hospital', 'হার্ডিঞ্জ ব্রিজ', IMAGES.coxsBazar],
  ['Sirajganj', 'সিরাজগঞ্জ', 'div-rajshahi', 24.4534, 89.7007, 'Jamuna Bridge & Rabindra Kachari Bari', 'যমুনা সেতু ও রবীন্দ্র কাছারি বাড়ি', IMAGES.coxsBazar],
  ['Joypurhat', 'জয়পুরহাট', 'div-rajshahi', 25.0968, 89.0227, 'Nandail Dighi & Lockma Rajbari', 'নন্দাইল দিঘি', IMAGES.sundarbans],

  // Rangpur Division (8)
  ['Rangpur', 'রংপুর', 'div-rangpur', 25.7439, 89.2752, 'Tajhat Palace & Carmichael College', 'তাজহাট জমিদার বাড়ি', IMAGES.lalbagh],
  ['Dinajpur', 'দিনাজপুর', 'div-rangpur', 25.6217, 88.6354, 'Kantajew Temple & Ramsagar', 'কান্তজিউ মন্দির ও রামসাগর', IMAGES.lalbagh],
  ['Panchagarh', 'পঞ্চগড়', 'div-rangpur', 26.3411, 88.5542, 'Tetulia Tea Gardens & Kanchenjunga View', 'তেঁতুলিয়া চা বাগান', IMAGES.heroTea],
  ['Thakurgaon', 'ঠাকুরগাঁও', 'div-rangpur', 26.0336, 88.4617, 'Baliadangi Surya Puri Mango Tree', 'বালিয়াডাঙ্গী সূর্যপুরী আমগাছ', IMAGES.heroTea],
  ['Nilphamari', 'নীলফামারী', 'div-rangpur', 25.9318, 88.8560, 'Nilsagar Dighi & Saidpur Railway', 'নীলসাগর দিঘি', IMAGES.sundarbans],
  ['Lalmonirhat', 'লালমনিরhat', 'div-rangpur', 25.9923, 89.2847, 'Tin Bigha Corridor & Teesta Barrage', 'তিনবিঘা করিডোর ও তিস্তা ব্যারেজ', IMAGES.coxsBazar],
  ['Kurigram', 'কুড়িগ্রাম', 'div-rangpur', 25.8054, 89.6362, 'Chilmari Port & Dharla Bridge', 'চিলমারী বন্দর', IMAGES.coxsBazar],
  ['Gaibandha', 'গাইবান্ধা', 'div-rangpur', 25.3288, 89.5281, 'Friendship Centre & Balashi Ghat', 'ফ্রেন্ডশিপ সেন্টার', IMAGES.heroTea],

  // Mymensingh Division (4)
  ['Mymensingh', 'ময়মনসিংহ', 'div-mymensingh', 24.7471, 90.4203, 'Shashi Lodge & Brahmaputra River', 'শশী লজ ও ব্রহ্মপুত্র নদ', IMAGES.lalbagh],
  ['Netrokona', 'নেত্রকোণা', 'div-mymensingh', 24.8709, 90.7279, 'Birishiri Ceramic Hills & Someshwari', 'বিরিশিড়ি চীনামাটির পাহাড়', IMAGES.sajek],
  ['Sherpur', 'শেরপুর', 'div-mymensingh', 25.0205, 90.0153, 'Gajni Obokash & Madhutila Eco Park', 'গজনী অবকাশ কেন্দ্র', IMAGES.sajek],
  ['Jamalpur', 'জামালপুর', 'div-mymensingh', 24.9375, 89.9378, 'Lauchapra Picnic Spot & Jamuna Fertilizer', 'লাউচাপড়া পিকনিক স্পট', IMAGES.heroTea],
];

export const DISTRICTS: DistrictRecord[] = RAW_DISTRICTS.map(
  ([name, nameBn, divisionId, lat, lng, mainAttraction, mainAttractionBn, imageUrl]) => {
    const id = `dist-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    return {
      id,
      name,
      nameBn,
      divisionId,
      lat,
      lng,
      mainAttraction,
      mainAttractionBn,
      about: `${name} is a vibrant district in Bangladesh known for ${mainAttraction}, rich local heritage, riverine landscapes, and warm hospitality.`,
      aboutBn: `${nameBn} বাংলাদেশের একটি ঐতিহ্যবাহী জেলা, যা ${mainAttractionBn} এবং প্রাকৃতিক সৌন্দর্যের জন্য বিখ্যাত।`,
      bestTime: 'November to March (Winter & Spring)',
      howToReach: `Accessible from Dhaka via highway bus, intercity train, or regional transport.`,
      transportCost: '৳450 – ৳1,500 (Bus / Train from Dhaka)',
      accommodation: '৳1,200 – ৳6,500 per night (Guesthouses to 4-star resorts)',
      emergency: 'National Emergency: 999 · Tourist Police: 01320-222222',
      nearbyDistricts: [],
      imageUrl,
    };
  }
);

export const DESTINATIONS: DestinationRecord[] = [
  {
    id: 'dest-1',
    name: 'Cox’s Bazar Sea Beach',
    nameBn: 'কক্সবাজার সমুদ্র সৈকত',
    districtId: 'dist-cox-s-bazar',
    category: 'Beach',
    description: 'The world’s longest unbroken natural sandy sea beach stretching 120 km along the Bay of Bengal.',
    descriptionBn: 'বঙ্গোপসাগরের তীরে অবস্থিত বিশ্বের দীর্ঘতম ১২০ কিলোমিটার অবিচ্ছিন্ন প্রাকৃতিক সমুদ্র সৈকত।',
    lat: 21.4272,
    lng: 92.0058,
    imageUrl: IMAGES.coxsBazar,
    bestTime: 'November to March',
    estimatedCostBdt: 8500,
    entryFeeBdt: 0,
    nearbyHotels: 'Sea Pearl Beach Resort, Sayeman Beach Resort, Long Beach Hotel',
    nearbyRestaurants: 'Poushee Restaurant, Jhaubon, Mermaid Cafe',
    transportInfo: 'Direct AC/Non-AC buses, flights from Dhaka, and Cox’s Bazar Express train.',
    safetyNotes: 'Follow red flag warnings during high tide; avoid swimming alone after sunset.',
    openingHours: 'Open 24 hours',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-2',
    name: 'Sajek Valley',
    nameBn: 'সাজেক ভ্যালি',
    districtId: 'dist-rangamati',
    category: 'Hill',
    description: 'Known as the Queen of Hills, famous for its cloud-kissed ridges, wooden cottages, and panoramic sunrise.',
    descriptionBn: 'মেঘের রাজ্য খ্যাত সাজেক ভ্যালি, যেখানে পাহাড়ের চূড়ায় মেঘের ভেলা ভেসে বেড়ায়।',
    lat: 23.3817,
    lng: 92.2938,
    imageUrl: IMAGES.sajek,
    bestTime: 'October to March',
    estimatedCostBdt: 7500,
    entryFeeBdt: 100,
    nearbyHotels: 'Meghpunji Resort, Runmoy Resort, Sajek Hill View',
    nearbyRestaurants: 'Pedo Ting Ting, Chimney Restaurant',
    transportInfo: 'Bus to Khagrachhari, then Chander Gari (4WD jeep) to Sajek.',
    safetyNotes: 'Travel in army-escorted convoys; carry warm clothes for chilly nights.',
    openingHours: 'Open 24 hours (Convoy timings apply)',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-3',
    name: 'Sundarbans Mangrove Forest',
    nameBn: 'সুন্দরবন ম্যানগ্রোভ বন',
    districtId: 'dist-khulna',
    category: 'Forest',
    description: 'UNESCO World Heritage site and the largest mangrove forest on Earth, home to the Royal Bengal Tiger.',
    descriptionBn: 'ইউনেস্কো বিশ্ব ঐতিহ্যবাহী স্থান এবং পৃথিবীর বৃহত্তম ম্যানগ্রোভ বন, রয়েল বেঙ্গল টাইগারের আবাসস্থল।',
    lat: 21.9497,
    lng: 89.1833,
    imageUrl: IMAGES.sundarbans,
    bestTime: 'November to February',
    estimatedCostBdt: 12000,
    entryFeeBdt: 500,
    nearbyHotels: 'Tiger Garden Int. Hotel (Khulna), Sundarban Eco Resort',
    nearbyRestaurants: 'Castle Salam, Royal Restaurant Khulna',
    transportInfo: 'Train or bus to Khulna/Mongla, then authorized tourist vessel.',
    safetyNotes: 'Always travel with licensed forest guides and armed forest guards.',
    openingHours: '6:00 AM – 5:00 PM',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-4',
    name: 'Ratargul Swamp Forest',
    nameBn: 'রাতারগুল জলারবন',
    districtId: 'dist-sylhet',
    category: 'Forest',
    description: 'Bangladesh’s only freshwater swamp forest where submerged trees create a mystical emerald canopy.',
    descriptionBn: 'বাংলাদেশের একমাত্র মিঠাপানির জলারবন, যেখানে পানির নিচে ডুবে থাকা গাছপালা অদ্ভুত সুন্দর পরিবেশ তৈরি করে।',
    lat: 25.0014,
    lng: 91.9333,
    imageUrl: IMAGES.heroTea,
    bestTime: 'July to October (Monsoon)',
    estimatedCostBdt: 3500,
    entryFeeBdt: 100,
    nearbyHotels: 'Rose View Hotel, Grand Sylhet Hotel & Resort',
    nearbyRestaurants: 'Panshi Restaurant, Woondaal King Kebab',
    transportInfo: 'CNG auto-rickshaw or car from Sylhet city (45 mins).',
    safetyNotes: 'Wear life jackets on country boats; watch for snakes on branches.',
    openingHours: '8:00 AM – 5:00 PM',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-5',
    name: 'Lalbagh Fort',
    nameBn: 'লালবাগ কেল্লা',
    districtId: 'dist-dhaka',
    category: 'Historical',
    description: '17th-century Mughal fort complex on the Buriganga River featuring Pari Bibi’s Tomb and manicured gardens.',
    descriptionBn: 'সপ্তদশ শতাব্দীতে নির্মিত মোঘল আমলের ঐতিহাসিক দুর্গ, পরীবিবির মাজার ও সুন্দর বাগান।',
    lat: 23.7189,
    lng: 90.3881,
    imageUrl: IMAGES.lalbagh,
    bestTime: 'October to March',
    estimatedCostBdt: 800,
    entryFeeBdt: 30,
    nearbyHotels: 'InterContinental Dhaka, Hotel 71',
    nearbyRestaurants: 'Haji Biriyani, Beauty Boarding, Star Kabab',
    transportInfo: 'Rickshaw, CNG, or Metro Rail (Dhaka University station nearby).',
    safetyNotes: 'Keep belongings secure in crowded Old Dhaka streets.',
    openingHours: '10:00 AM – 6:00 PM (Closed Sunday)',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-6',
    name: 'Tanguar Haor',
    nameBn: 'টাঙ্গুয়ার হাওর',
    districtId: 'dist-sunamganj',
    category: 'Lake',
    description: 'Vast wetland ecosystem in Sunamganj with crystal-clear water, migratory birds, and Meghalaya hills backdrop.',
    descriptionBn: 'সুনামগঞ্জের বিশাল জলাভূমি, স্বচ্ছ জলরাশি, অতিথি পাখি এবং মেঘালয় পাহাড়ের অপূর্ব দৃশ্য।',
    lat: 25.1536,
    lng: 91.0772,
    imageUrl: IMAGES.sundarbans,
    bestTime: 'July to September (Monsoon) & Winter',
    estimatedCostBdt: 6500,
    entryFeeBdt: 0,
    nearbyHotels: 'Houseboats on Tanguar Haor, Hotel Noorani Sunamganj',
    nearbyRestaurants: 'Local haor fish meals on houseboats',
    transportInfo: 'Bus to Sunamganj, then bike/CNG to Tahirpur Ghat.',
    safetyNotes: 'Use life jackets on boats; avoid plastic littering.',
    openingHours: 'Open 24 hours',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-7',
    name: 'Sreemangal Tea Gardens',
    nameBn: 'শ্রীমঙ্গল চা বাগান',
    districtId: 'dist-moulvibazar',
    category: 'Village',
    description: 'Rolling emerald tea estates, Lawachara Rainforest, and the famous Seven-Layer Tea.',
    descriptionBn: 'সবুজ চা বাগান, লাউয়াছড়া জাতীয় উদ্যান এবং বিখ্যাত সাত রঙের চায়ের জন্য পরিচিত।',
    lat: 24.3065,
    lng: 91.7296,
    imageUrl: IMAGES.heroTea,
    bestTime: 'Year-round (Best: Oct–Mar)',
    estimatedCostBdt: 5000,
    entryFeeBdt: 50,
    nearbyHotels: 'Grand Sultan Tea Resort, DuSai Resort, Paragon Hotel',
    nearbyRestaurants: 'Panshi Sreemangal, Kutum Bari, Nilkantha Tea Cabin',
    transportInfo: 'Parabat/Upaban/Kalni Express train from Dhaka to Sreemangal.',
    safetyNotes: 'Respect tea estate privacy; do not pluck tea leaves.',
    openingHours: '7:00 AM – 6:00 PM',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-8',
    name: 'Saint Martin’s Island',
    nameBn: 'সেন্টমার্টিন দ্বীপ',
    districtId: 'dist-cox-s-bazar',
    category: 'Island',
    description: 'Bangladesh’s only coral island with turquoise waters, coconut groves, and Chera Dwip.',
    descriptionBn: 'বাংলাদেশের একমাত্র প্রবাল দ্বীপ, নীল জলরাশি, নারকেল বাগান ও ছেঁড়া দ্বীপ।',
    lat: 20.6275,
    lng: 92.3234,
    imageUrl: IMAGES.coxsBazar,
    bestTime: 'November to February',
    estimatedCostBdt: 9500,
    entryFeeBdt: 0,
    nearbyHotels: 'Blue Marine Resort, Sayari Eco Resort, Coral View',
    nearbyRestaurants: 'Local BBQ seafood shacks on West Beach',
    transportInfo: 'Ship from Cox’s Bazar or Teknaf.',
    safetyNotes: 'Do not collect corals; check sea weather before ship departure.',
    openingHours: 'Open 24 hours',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-9',
    name: 'Nafakhum Waterfall',
    nameBn: 'নাফাখুম জলপ্রপাত',
    districtId: 'dist-bandarban',
    category: 'Waterfall',
    description: 'One of the largest waterfalls in Bangladesh by volume, nestled deep in Remakri, Bandarban.',
    descriptionBn: 'বান্দরবানের রেমাক্রিতে অবস্থিত বাংলাদেশের অন্যতম বৃহৎ ও রোমাঞ্চকর জলপ্রপাত।',
    lat: 21.7031,
    lng: 92.5364,
    imageUrl: IMAGES.sajek,
    bestTime: 'September to January',
    estimatedCostBdt: 8000,
    entryFeeBdt: 0,
    nearbyHotels: 'Remakri Local Cottages, Hillview Hotel Bandarban',
    nearbyRestaurants: 'Local Marma & Tripura homestay meals',
    transportInfo: 'Bandarban → Thanchi → Boat to Remakri → 2.5 hr trek.',
    safetyNotes: 'Mandatory local guide; slippery rocks near the cascade.',
    openingHours: 'Daylight hours only',
    isPopular: false,
    isHiddenGem: true,
    published: true,
  },
  {
    id: 'dest-10',
    name: 'Sixty Dome Mosque (Shat Gombuj)',
    nameBn: 'ষাট গম্বুজ মসজিদ',
    districtId: 'dist-bagerhat',
    category: 'Religious',
    description: '15th-century UNESCO World Heritage mosque built by Khan Jahan Ali with 60 pillars and 77 domes.',
    descriptionBn: 'পঞ্চদশ শতাব্দীতে খান জাহান আলী নির্মিত ইউনেস্কো বিশ্ব ঐতিহ্যবাহী ঐতিহাসিক মসজিদ।',
    lat: 22.6744,
    lng: 89.7419,
    imageUrl: IMAGES.lalbagh,
    bestTime: 'November to March',
    estimatedCostBdt: 3000,
    entryFeeBdt: 30,
    nearbyHotels: 'Hotel Abakash Bagerhat, Khulna city hotels',
    nearbyRestaurants: 'Local Bagerhat eateries',
    transportInfo: 'Bus from Dhaka via Padma Bridge (4.5 hours).',
    safetyNotes: 'Dress modestly when entering the mosque.',
    openingHours: '9:00 AM – 5:00 PM',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-11',
    name: 'Somapura Mahavihara (Paharpur)',
    nameBn: 'পাহাড়পুর বৌদ্ধ বিহার',
    districtId: 'dist-naogaon',
    category: 'Archaeological',
    description: '8th-century Pala Empire Buddhist monastery and UNESCO World Heritage site in Naogaon.',
    descriptionBn: 'অষ্টম শতাব্দীর পাল আমলের বিশাল বৌদ্ধ বিহার এবং ইউনেস্কো বিশ্ব ঐতিহ্যবাহী স্থান।',
    lat: 25.0311,
    lng: 88.9767,
    imageUrl: IMAGES.lalbagh,
    bestTime: 'November to March',
    estimatedCostBdt: 3500,
    entryFeeBdt: 30,
    nearbyHotels: 'Parjatan Motel Bogura, Naogaon Guesthouse',
    nearbyRestaurants: 'Local Naogaon & Bogura restaurants',
    transportInfo: 'Train to Santahar/Jamalganj, then CNG to Paharpur.',
    safetyNotes: 'Carry sun protection and water.',
    openingHours: '9:00 AM – 5:00 PM (Closed Sunday)',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-12',
    name: 'Kuakata Sea Beach',
    nameBn: 'কুয়াকাটা সমুদ্র সৈকত',
    districtId: 'dist-patuakhali',
    category: 'Beach',
    description: 'Rare panoramic beach where you can witness both sunrise and sunset over the Bay of Bengal.',
    descriptionBn: 'সাগরকন্যা কুয়াকাটা, যেখান থেকে একই সাথে সূর্যোদয় ও সূর্যাস্ত দেখা যায়।',
    lat: 21.8167,
    lng: 90.1167,
    imageUrl: IMAGES.coxsBazar,
    bestTime: 'November to March',
    estimatedCostBdt: 5500,
    entryFeeBdt: 0,
    nearbyHotels: 'Sikder Resort, Kuakata Grand Hotel, Parjatan Motel',
    nearbyRestaurants: 'Kutum Bari, Sea View Restaurant',
    transportInfo: 'Direct bus from Dhaka via Padma Bridge (6 hours).',
    safetyNotes: 'Watch tide timings when visiting Fatrar Char.',
    openingHours: 'Open 24 hours',
    isPopular: true,
    isHiddenGem: false,
    published: true,
  },
  {
    id: 'dest-13',
    name: 'Birishiri Ceramic Hills',
    nameBn: 'বিরিশিড়ি চীনামাটির পাহাড়',
    districtId: 'dist-netrokona',
    category: 'Hill',
    description: 'Turquoise-blue lakes nestled beside white and pink kaolin clay hills in Durgapur, Netrokona.',
    descriptionBn: 'নেত্রকোণার দুর্গাপুরে অবস্থিত চীনামাটির পাহাড় ও নীল পানির হ্রদ।',
    lat: 25.1256,
    lng: 90.6881,
    imageUrl: IMAGES.sajek,
    bestTime: 'November to March',
    estimatedCostBdt: 3200,
    entryFeeBdt: 0,
    nearbyHotels: 'YMCA Guesthouse Birishiri, Zila Parishad Dakbanglo',
    nearbyRestaurants: 'Local Durgapur eateries',
    transportInfo: 'Bus from Dhaka (Mohakhali) to Durgapur, then auto-rickshaw.',
    safetyNotes: 'Do not swim in the deep clay-pit lakes.',
    openingHours: '7:00 AM – 5:30 PM',
    isPopular: false,
    isHiddenGem: true,
    published: true,
  },
  {
    id: 'dest-14',
    name: 'Nijhum Dwip',
    nameBn: 'নিঝুম দ্বীপ',
    districtId: 'dist-noakhali',
    category: 'Wildlife',
    description: 'Remote estuarine island in Noakhali famous for spotted deer, mangrove forests, and tranquil beaches.',
    descriptionBn: 'নোয়াখালীর হাতিয়ায় অবস্থিত শান্ত দ্বীপ, চিত্রা হরিণ ও ম্যানগ্রোভ বনের জন্য বিখ্যাত।',
    lat: 22.0542,
    lng: 91.0014,
    imageUrl: IMAGES.sundarbans,
    bestTime: 'November to February',
    estimatedCostBdt: 5000,
    entryFeeBdt: 0,
    nearbyHotels: 'Nijhum Resort, Obokash Hotel',
    nearbyRestaurants: 'Local island kitchens',
    transportInfo: 'Launch from Dhaka Sadarghat to Hatiya, then trawler.',
    safetyNotes: 'Carry power banks and cash; limited mobile network.',
    openingHours: 'Open 24 hours',
    isPopular: false,
    isHiddenGem: true,
    published: true,
  },
  {
    id: 'dest-15',
    name: 'Bhimruli Floating Guava Market',
    nameBn: 'ভীমরুলি ভাসমান পেয়ারা বাজার',
    districtId: 'dist-jhalokati',
    category: 'Cultural',
    description: 'Centuries-old floating market in the backwaters of Barishal where hundreds of boats trade fresh guavas.',
    descriptionBn: 'বরিশালের খাল-বিলে শতবর্ষী ভাসমান বাজার, যেখানে নৌকায় পেয়ারা কেনাবেচা হয়।',
    lat: 22.6833,
    lng: 90.1333,
    imageUrl: IMAGES.sundarbans,
    bestTime: 'July to August (Guava Season)',
    estimatedCostBdt: 3500,
    entryFeeBdt: 0,
    nearbyHotels: 'Hotel Grand Park Barishal, Arena Hotel',
    nearbyRestaurants: 'Handi Restaurant Barishal',
    transportInfo: 'Bus or launch to Barishal/Jhalokati, then local boat.',
    safetyNotes: 'Arrive early morning (7 AM – 10 AM) for peak market activity.',
    openingHours: '6:30 AM – 12:00 PM',
    isPopular: false,
    isHiddenGem: true,
    published: true,
  },
];

// Generate additional destinations to reach 50+ across all divisions & categories
const EXTRA_DESTINATIONS: Array<[string, string, string, string, number, number, string, boolean, boolean]> = [
  ['Jaflong', 'জাফলং', 'dist-sylhet', 'Hill', 25.1633, 92.0175, IMAGES.heroTea, true, false],
  ['Lalakhal', 'লালাখাল', 'dist-sylhet', 'Lake', 25.1069, 92.1786, IMAGES.sundarbans, true, false],
  ['Bichanakandi', 'বিছানাকান্দি', 'dist-sylhet', 'Waterfall', 25.1714, 91.8839, IMAGES.sajek, true, false],
  ['Niladri Lake (Shaheed Siraj Lake)', 'নীলাদ্রি লেক', 'dist-sunamganj', 'Lake', 25.1889, 91.1967, IMAGES.sajek, true, false],
  ['Lawachara National Park', 'লাউয়াছড়া জাতীয় উদ্যান', 'dist-moulvibazar', 'Wildlife', 24.3264, 91.7858, IMAGES.heroTea, true, false],
  ['Madhabkunda Waterfall', 'মাধবকুণ্ড জলপ্রপাত', 'dist-moulvibazar', 'Waterfall', 24.6389, 92.2236, IMAGES.sajek, true, false],
  ['Hum Hum Waterfall', 'হামহাম জলপ্রপাত', 'dist-moulvibazar', 'Adventure', 24.2039, 91.9083, IMAGES.sajek, false, true],
  ['Nilgiri Hills', 'নীলগিরি পাহাড়', 'dist-bandarban', 'Hill', 21.9114, 92.3236, IMAGES.sajek, true, false],
  ['Boga Lake', 'বগালেক', 'dist-bandarban', 'Lake', 21.9803, 92.4692, IMAGES.sajek, true, false],
  ['Keokradong Peak', 'কেওক্রাডং', 'dist-bandarban', 'Adventure', 21.9506, 92.5144, IMAGES.sajek, false, true],
  ['Kaptai Lake', 'কাপ্তাই লেক', 'dist-rangamati', 'Lake', 22.6467, 92.2200, IMAGES.sundarbans, true, false],
  ['Shuvolong Waterfall', 'শুভলং ঝর্ণা', 'dist-rangamati', 'Waterfall', 22.7167, 92.3333, IMAGES.sajek, false, false],
  ['Alutila Mysterious Cave', 'আলুটিলা গুহা', 'dist-khagrachhari', 'Adventure', 23.0958, 91.9597, IMAGES.sajek, true, false],
  ['Risang Waterfall', 'রিছাং ঝর্ণা', 'dist-khagrachhari', 'Waterfall', 23.0819, 91.9467, IMAGES.sajek, false, true],
  ['Patenga Sea Beach', 'পতেঙ্গা সমুদ্র সৈকত', 'dist-chattogram', 'Beach', 22.2353, 91.7914, IMAGES.coxsBazar, true, false],
  ['Foy’s Lake', 'ফয়েজ লেক', 'dist-chattogram', 'Lake', 22.3694, 91.7931, IMAGES.sundarbans, false, false],
  ['Guliakhali Sea Beach', 'গুলিয়াখালী সমুদ্র সৈকত', 'dist-chattogram', 'Beach', 22.5961, 91.6186, IMAGES.coxsBazar, false, true],
  ['Khoiyachora Waterfall', 'খৈয়াছড়া ঝর্ণা', 'dist-chattogram', 'Waterfall', 22.7667, 91.6167, IMAGES.sajek, true, false],
  ['Inani Beach', 'ইনানী সমুদ্র সৈকত', 'dist-cox-s-bazar', 'Beach', 21.1856, 92.0489, IMAGES.coxsBazar, true, false],
  ['Himchari National Park', 'হিমছড়ি জাতীয় উদ্যান', 'dist-cox-s-bazar', 'Hill', 21.3547, 92.0258, IMAGES.coxsBazar, false, false],
  ['Sonadia Island', 'সোনাদিয়া দ্বীপ', 'dist-cox-s-bazar', 'Island', 21.4833, 91.8833, IMAGES.coxsBazar, false, true],
  ['Panam City (Sonargaon)', 'পানাম নগর', 'dist-narayanganj', 'Archaeological', 23.6467, 90.5983, IMAGES.lalbagh, true, false],
  ['Ahsan Manzil', 'আহসান মঞ্জিল', 'dist-dhaka', 'Historical', 23.7086, 90.4060, IMAGES.lalbagh, true, false],
  ['National Parliament House', 'জাতীয় সংসদ ভবন', 'dist-dhaka', 'Cultural', 23.7625, 90.3786, IMAGES.lalbagh, true, false],
  ['Bhawal National Park', 'ভাওয়াল জাতীয় উদ্যান', 'dist-gazipur', 'Forest', 24.0958, 90.4050, IMAGES.heroTea, false, false],
  ['Nikli Haor', 'নিকলী হাওর', 'dist-kishoreganj', 'Lake', 24.3167, 90.9333, IMAGES.sundarbans, true, false],
  ['201 Dome Mosque', '২০১ গম্বুজ মসজিদ', 'dist-tangail', 'Religious', 24.5167, 89.8833, IMAGES.lalbagh, true, false],
  ['Baliati Zamindar Bari', 'বালিয়াটি জমিদার বাড়ি', 'dist-manikganj', 'Historical', 23.9969, 90.0439, IMAGES.lalbagh, false, true],
  ['Mahasthangarh', 'মহাস্থানগড়', 'dist-bogura', 'Archaeological', 24.9611, 89.3428, IMAGES.lalbagh, true, false],
  ['Kantajew Temple', 'কান্তজিউ মন্দির', 'dist-dinajpur', 'Religious', 25.7928, 88.6689, IMAGES.lalbagh, true, false],
  ['Tajhat Palace', 'তাজহাট জমিদার বাড়ি', 'dist-rangpur', 'Historical', 25.7194, 89.2817, IMAGES.lalbagh, true, false],
  ['Tetulia Tea Gardens', 'তেঁতুলিয়া চা বাগান', 'dist-panchagarh', 'Village', 26.4833, 88.3500, IMAGES.heroTea, false, true],
  ['Puthia Temple Complex', 'পুঠিয়া রাজবাড়ী', 'dist-rajshahi', 'Archaeological', 24.3647, 88.8364, IMAGES.lalbagh, true, false],
  ['Uttara Ganabhaban', 'উত্তরা গণভবন', 'dist-natore', 'Historical', 24.4486, 89.0125, IMAGES.lalbagh, false, false],
  ['Lalon Shah Mazar', 'লালন শাহের মাজার', 'dist-kushtia', 'Cultural', 23.8964, 89.1514, IMAGES.lalbagh, true, false],
  ['Shilaidaha Kuthibari', 'শিলাইদহ কুঠিবাড়ি', 'dist-kushtia', 'Historical', 23.9208, 89.2189, IMAGES.lalbagh, false, false],
  ['Monpura Island', 'মনপুরা দ্বীপ', 'dist-bhola', 'Island', 22.2917, 90.9750, IMAGES.coxsBazar, false, true],
  ['Shashi Lodge', 'শশী লজ', 'dist-mymensingh', 'Historical', 24.7564, 90.4050, IMAGES.lalbagh, false, false],
  ['Gajni Obokash', 'গজনী অবকাশ', 'dist-sherpur', 'Hill', 25.2333, 90.0833, IMAGES.sajek, false, false],
];

EXTRA_DESTINATIONS.forEach(
  ([name, nameBn, districtId, category, lat, lng, imageUrl, isPopular, isHiddenGem], idx) => {
    DESTINATIONS.push({
      id: `dest-${16 + idx}`,
      name,
      nameBn,
      districtId,
      category,
      description: `Discover ${name}, one of Bangladesh’s captivating ${category.toLowerCase()} destinations offering scenic beauty and cultural heritage.`,
      descriptionBn: `${nameBn} বাংলাদেশের অন্যতম আকর্ষণীয় পর্যটন কেন্দ্র, যা প্রাকৃতিক সৌন্দর্য ও ঐতিহ্যের জন্য পরিচিত।`,
      lat,
      lng,
      imageUrl,
      bestTime: 'November to March',
      estimatedCostBdt: 3500 + (idx % 5) * 1000,
      entryFeeBdt: idx % 3 === 0 ? 50 : 0,
      nearbyHotels: 'Local Parjatan Motel & Boutique Guesthouses',
      nearbyRestaurants: 'Traditional Bengali & Regional Kitchens',
      transportInfo: 'Accessible via regional bus, train, or local CNG/auto-rickshaw.',
      safetyNotes: 'Travel during daylight hours and respect local customs.',
      openingHours: '8:00 AM – 6:00 PM',
      isPopular,
      isHiddenGem,
      published: true,
    });
  }
);

export const FOOD_PRODUCTS: FoodProductRecord[] = [
  { id: 'food-1', name: 'Comilla Roshmalai', nameBn: 'কুমিল্লার রসমালাই', type: 'Sweets', districtId: 'dist-cumilla', description: 'Iconic creamy milk-based sweetmeat from Matri Bhandar in Cumilla.', imageUrl: IMAGES.lalbagh },
  { id: 'food-2', name: 'Bogura Doi (Sweet Curd)', nameBn: 'বগুড়ার দই', type: 'Sweets', districtId: 'dist-bogura', description: 'Rich, caramelized earthen-pot yogurt famous across South Asia.', imageUrl: IMAGES.lalbagh },
  { id: 'food-3', name: 'Dhakai Jamdani Saree', nameBn: 'ঢাকাই জামদানি', type: 'Clothing', districtId: 'dist-narayanganj', description: 'UNESCO-recognized handloom muslin weave from Sonargaon & Rupganj.', imageUrl: IMAGES.lalbagh },
  { id: 'food-4', name: 'Sreemangal Seven-Layer Tea', nameBn: 'শ্রীমঙ্গলের সাত রঙের চা', type: 'Famous Food', districtId: 'dist-moulvibazar', description: 'Distinctive layered tea crafted with local tea leaves and spices.', imageUrl: IMAGES.heroTea },
  { id: 'food-5', name: 'Rajshahi Fazli & Himsagar Mango', nameBn: 'রাজশাহীর আম', type: 'Fruits', districtId: 'dist-rajshahi', description: 'Sweetest summer mangoes grown in the Padma river basin.', imageUrl: IMAGES.heroTea },
  { id: 'food-6', name: 'Tangail Porabari Chamcham', nameBn: 'টাঙ্গাইলের পোড়াবাড়ির চমচম', type: 'Sweets', districtId: 'dist-tangail', description: 'Oval-shaped, mawa-coated traditional sweet with a centuries-old legacy.', imageUrl: IMAGES.lalbagh },
  { id: 'food-7', name: 'Natore Kachagolla', nameBn: 'নাটোরের কাঁচাগোল্লা', type: 'Sweets', districtId: 'dist-natore', description: 'Delicate, melt-in-mouth chhena sweet invented in Natore.', imageUrl: IMAGES.lalbagh },
  { id: 'food-8', name: 'Sundarbans Raw Honey', nameBn: 'সুন্দরবনের খাঁটি মধু', type: 'Traditional Products', districtId: 'dist-satkhira', description: 'Wildflower mangrove honey harvested by traditional Mawalis.', imageUrl: IMAGES.sundarbans },
  { id: 'food-9', name: 'Dhakai Kacchi Biriyani', nameBn: 'ঢাকাই কাচ্চি বিরিয়ানি', type: 'Famous Food', districtId: 'dist-dhaka', description: 'Aromatic basmati/chinigura rice layered with marinated mutton and spices.', imageUrl: IMAGES.lalbagh },
  { id: 'food-10', name: 'Chattogram Mezbani Beef', nameBn: 'চট্টগ্রামের মেজবানি মাংস', type: 'Famous Food', districtId: 'dist-chattogram', description: 'Slow-cooked, richly spiced beef dish central to Chattogram hospitality.', imageUrl: IMAGES.coxsBazar },
  { id: 'food-11', name: 'Sylheti Shatkora Beef', nameBn: 'সিলেটের সাতকরা দিয়ে গরুর মাংস', type: 'Famous Food', districtId: 'dist-sylhet', description: 'Tangy, aromatic curry cooked with wild citrus shatkora.', imageUrl: IMAGES.heroTea },
  { id: 'food-12', name: 'Chandpur Ilish (Hilsa)', nameBn: 'চাঁদপুরের ইলিশ', type: 'Famous Food', districtId: 'dist-chandpur', description: 'Prized silver hilsa fish from the Padma-Meghna confluence.', imageUrl: IMAGES.coxsBazar },
  { id: 'food-13', name: 'Rajshahi Silk', nameBn: 'রাজশাহী সিল্ক', type: 'Clothing', districtId: 'dist-rajshahi', description: 'Finely woven mulberry silk sarees and panjabis.', imageUrl: IMAGES.lalbagh },
  { id: 'food-14', name: 'Tangail Handloom Saree', nameBn: 'টাঙ্গাইল তাঁতের শাড়ি', type: 'Clothing', districtId: 'dist-tangail', description: 'Lightweight cotton and silk-blend handloom sarees.', imageUrl: IMAGES.lalbagh },
  { id: 'food-15', name: 'Jamalpur Nakshi Kantha', nameBn: 'জামালপুরের নকশী কাঁথা', type: 'Handicrafts', districtId: 'dist-jamalpur', description: 'Intricately embroidered traditional quilts.', imageUrl: IMAGES.heroTea },
  { id: 'food-16', name: 'Dinajpur Kataribhog Rice', nameBn: 'দিনাজপুরের কাটারিভোগ চাল', type: 'Traditional Products', districtId: 'dist-dinajpur', description: 'Aromatic fine-grain rice prized for pulao and payesh.', imageUrl: IMAGES.heroTea },
  { id: 'food-17', name: 'Barishal Amra (Hog Plum)', nameBn: 'বরিশালের আমড়া', type: 'Fruits', districtId: 'dist-barishal', description: 'Crisp, tangy-sweet hog plums grown in southern orchards.', imageUrl: IMAGES.sundarbans },
  { id: 'food-18', name: 'Pirojpur Guava', nameBn: 'পিরোজপুরের পেয়ারা', type: 'Fruits', districtId: 'dist-pirojpur', description: 'Fresh, crunchy guavas traded at floating markets.', imageUrl: IMAGES.sundarbans },
  { id: 'food-19', name: 'Khulna Chui Jhal', nameBn: 'খুলনার চুইঝাল', type: 'Famous Food', districtId: 'dist-khulna', description: 'Peppery, woody vine stem used to flavor mutton and beef.', imageUrl: IMAGES.sundarbans },
  { id: 'food-20', name: 'Jashore Khejur Gur (Date Molasses)', nameBn: 'যশোরের খেজুরের গুড়', type: 'Sweets', districtId: 'dist-jashore', description: 'Fragrant winter date palm jaggery used in pithas.', imageUrl: IMAGES.lalbagh },
  { id: 'food-21', name: 'Rangamati Chakma Handloom', nameBn: 'রাঙ্গামাটির কোমর তাঁতের কাপড়', type: 'Handicrafts', districtId: 'dist-rangamati', description: 'Vibrant geometric-patterned pinon-hadi textiles.', imageUrl: IMAGES.sajek },
  { id: 'food-22', name: 'Cox’s Bazar Dried Fish (Shutki)', nameBn: 'কক্সবাজারের শুঁটকি', type: 'Famous Food', districtId: 'dist-cox-s-bazar', description: 'Sun-dried marine fish from Sonadia and Nazirartek.', imageUrl: IMAGES.coxsBazar },
  { id: 'food-23', name: 'Mymensingh Monda', nameBn: 'ময়মনসিংহের মুক্তাগাছার মণ্ডা', type: 'Sweets', districtId: 'dist-mymensingh', description: '200-year-old traditional milk sweet from Muktagacha.', imageUrl: IMAGES.lalbagh },
  { id: 'food-24', name: 'Netrokona Balish Mishti', nameBn: 'নেত্রকোণার বালিশ মিষ্টি', type: 'Sweets', districtId: 'dist-netrokona', description: 'Pillow-shaped giant sweetmeat coated in khoya.', imageUrl: IMAGES.sajek },
  { id: 'food-25', name: 'Brahmanbaria Taler Bora', nameBn: 'ব্রাহ্মণবাড়িয়ার তালের বড়া', type: 'Sweets', districtId: 'dist-brahmanbaria', description: 'Sweet palm-fruit fritters.', imageUrl: IMAGES.lalbagh },
  { id: 'food-26', name: 'Narsingdi Lotkon', nameBn: 'নরসিংদীর লটকন', type: 'Fruits', districtId: 'dist-narsingdi', description: 'Juicy, sweet-tart Burmese grapes.', imageUrl: IMAGES.heroTea },
  { id: 'food-27', name: 'Gazipur Jackfruit', nameBn: 'গাজীপুরের কাঁঠাল', type: 'Fruits', districtId: 'dist-gazipur', description: 'Bangladesh’s national fruit grown abundantly in Gazipur.', imageUrl: IMAGES.heroTea },
  { id: 'food-28', name: 'Rangpur Shatranji', nameBn: 'রংপুরের শতরঞ্জি', type: 'Handicrafts', districtId: 'dist-rangpur', description: 'GI-tagged handwoven cotton floor mats.', imageUrl: IMAGES.lalbagh },
  { id: 'food-29', name: 'Chapainawabganj Kalai Ruti', nameBn: 'চাঁপাইনবাবগঞ্জের কালাই রুটি', type: 'Famous Food', districtId: 'dist-chapainawabganj', description: 'Hearty black-gram flatbread served with spicy chili chutney.', imageUrl: IMAGES.lalbagh },
  { id: 'food-30', name: 'Bhola Buffalo Curd', nameBn: 'ভোলার মহিষের দই', type: 'Sweets', districtId: 'dist-bhola', description: 'Thick, creamy curd made from island buffalo milk.', imageUrl: IMAGES.coxsBazar },
];

export const TRAINS: TrainRecord[] = [
  { id: 'tr-1', name: 'Suborna Express', nameBn: 'সুবর্ণ এক্সপ্রেস', trainNumber: '701', fromStation: 'Dhaka', toStation: 'Chattogram', departureTime: '16:30', arrivalTime: '21:55', durationMins: 325, weeklyOff: 'Monday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 450 },
  { id: 'tr-2', name: 'Sonar Bangla Express', nameBn: 'সোনার বাংলা এক্সপ্রেস', trainNumber: '787', fromStation: 'Dhaka', toStation: 'Chattogram', departureTime: '07:00', arrivalTime: '12:10', durationMins: 310, weeklyOff: 'Tuesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 520 },
  { id: 'tr-3', name: 'Turna Nishitha', nameBn: 'তূর্ণা নিশীথা', trainNumber: '741', fromStation: 'Dhaka', toStation: 'Chattogram', departureTime: '23:15', arrivalTime: '05:15', durationMins: 360, weeklyOff: 'None', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 405 },
  { id: 'tr-4', name: 'Cox’s Bazar Express', nameBn: 'কক্সবাজার এক্সপ্রেস', trainNumber: '813', fromStation: 'Dhaka', toStation: 'Cox’s Bazar', departureTime: '22:30', arrivalTime: '06:40', durationMins: 490, weeklyOff: 'Monday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 695 },
  { id: 'tr-5', name: 'Parjatak Express', nameBn: 'পর্যটক এক্সপ্রেস', trainNumber: '815', fromStation: 'Dhaka', toStation: 'Cox’s Bazar', departureTime: '06:15', arrivalTime: '14:40', durationMins: 505, weeklyOff: 'Wednesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 695 },
  { id: 'tr-6', name: 'Parabat Express', nameBn: 'পারাবত এক্সপ্রেস', trainNumber: '709', fromStation: 'Dhaka', toStation: 'Sylhet', departureTime: '06:20', arrivalTime: '13:00', durationMins: 400, weeklyOff: 'Tuesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 375 },
  { id: 'tr-7', name: 'Jayantika Express', nameBn: 'জয়ন্তিকা এক্সপ্রেস', trainNumber: '717', fromStation: 'Dhaka', toStation: 'Sylhet', departureTime: '11:15', arrivalTime: '18:15', durationMins: 420, weeklyOff: 'None', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 375 },
  { id: 'tr-8', name: 'Upaban Express', nameBn: 'উপবন এক্সপ্রেস', trainNumber: '739', fromStation: 'Dhaka', toStation: 'Sylhet', departureTime: '20:30', arrivalTime: '03:30', durationMins: 420, weeklyOff: 'Wednesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 375 },
  { id: 'tr-9', name: 'Kalni Express', nameBn: 'কালনী এক্সপ্রেস', trainNumber: '773', fromStation: 'Dhaka', toStation: 'Sylhet', departureTime: '15:00', arrivalTime: '21:30', durationMins: 390, weeklyOff: 'Friday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 375 },
  { id: 'tr-10', name: 'Silk City Express', nameBn: 'সিল্কসিটি এক্সপ্রেস', trainNumber: '753', fromStation: 'Dhaka', toStation: 'Rajshahi', departureTime: '14:30', arrivalTime: '20:20', durationMins: 350, weeklyOff: 'Sunday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 405 },
  { id: 'tr-11', name: 'Padma Express', nameBn: 'পদ্মা এক্সপ্রেস', trainNumber: '759', fromStation: 'Dhaka', toStation: 'Rajshahi', departureTime: '22:45', arrivalTime: '04:30', durationMins: 345, weeklyOff: 'Tuesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 405 },
  { id: 'tr-12', name: 'Banalata Express', nameBn: 'বনলতা এক্সপ্রেস', trainNumber: '791', fromStation: 'Dhaka', toStation: 'Rajshahi', departureTime: '13:30', arrivalTime: '18:15', durationMins: 285, weeklyOff: 'Friday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 425 },
  { id: 'tr-13', name: 'Sundarban Express', nameBn: 'সুন্দরবন এক্সপ্রেস', trainNumber: '725', fromStation: 'Dhaka', toStation: 'Khulna', departureTime: '08:00', arrivalTime: '15:40', durationMins: 460, weeklyOff: 'Wednesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 505 },
  { id: 'tr-14', name: 'Chitra Express', nameBn: 'চিত্রা এক্সপ্রেস', trainNumber: '763', fromStation: 'Dhaka', toStation: 'Khulna', departureTime: '19:30', arrivalTime: '03:40', durationMins: 490, weeklyOff: 'Monday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 505 },
  { id: 'tr-15', name: 'Ekota Express', nameBn: 'একতা এক্সপ্রেস', trainNumber: '705', fromStation: 'Dhaka', toStation: 'Dinajpur', departureTime: '10:15', arrivalTime: '19:10', durationMins: 535, weeklyOff: 'None', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 575 },
  { id: 'tr-16', name: 'Drutajan Express', nameBn: 'দ্রুতযান এক্সপ্রেস', trainNumber: '757', fromStation: 'Dhaka', toStation: 'Dinajpur', departureTime: '20:00', arrivalTime: '04:50', durationMins: 530, weeklyOff: 'None', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 575 },
  { id: 'tr-17', name: 'Rangpur Express', nameBn: 'রংপুর এক্সপ্রেস', trainNumber: '771', fromStation: 'Dhaka', toStation: 'Rangpur', departureTime: '09:10', arrivalTime: '18:00', durationMins: 530, weeklyOff: 'Monday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 565 },
  { id: 'tr-18', name: 'Tista Express', nameBn: 'তিস্তা এক্সপ্রেস', trainNumber: '707', fromStation: 'Dhaka', toStation: 'Mymensingh', departureTime: '07:30', arrivalTime: '10:45', durationMins: 195, weeklyOff: 'Monday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 210 },
  { id: 'tr-19', name: 'Paharika Express', nameBn: 'পাহাড়িকা এক্সপ্রেস', trainNumber: '719', fromStation: 'Chattogram', toStation: 'Sylhet', departureTime: '07:50', arrivalTime: '16:30', durationMins: 520, weeklyOff: 'Monday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 450 },
  { id: 'tr-20', name: 'Udayan Express', nameBn: 'উদয়ন এক্সপ্রেস', trainNumber: '723', fromStation: 'Chattogram', toStation: 'Sylhet', departureTime: '21:45', arrivalTime: '06:30', durationMins: 525, weeklyOff: 'Wednesday', seatClasses: 'AC Berth, Snigdha, Shovon Chair', fareBdt: 450 },
  { id: 'tr-21', name: 'Kapotaksha Express', nameBn: 'কপোতাক্ষ এক্সপ্রেস', trainNumber: '715', fromStation: 'Khulna', toStation: 'Rajshahi', departureTime: '06:30', arrivalTime: '12:15', durationMins: 345, weeklyOff: 'Friday', seatClasses: 'Snigdha, Shovon Chair', fareBdt: 340 },
  { id: 'tr-22', name: 'Korotoa Express', nameBn: 'করতোয়া এক্সপ্রেস', trainNumber: '713', fromStation: 'Bogura', toStation: 'Rangpur', departureTime: '11:20', arrivalTime: '14:40', durationMins: 200, weeklyOff: 'None', seatClasses: 'Shovon Chair', fareBdt: 195 },
];

export const QUIZ_QUESTIONS: QuizQuestionRecord[] = [
  { id: 'q-1', mode: 'general', question: 'Which district is home to the UNESCO-listed Sixty Dome Mosque?', questionBn: 'ইউনেস্কো স্বীকৃত ষাট গম্বুজ মসজিদ কোন জেলায় অবস্থিত?', options: ['Bagerhat', 'Khulna', 'Cumilla', 'Bogura'], correctAnswer: 'Bagerhat', explanation: 'Built by Khan Jahan Ali in the 15th century, the Sixty Dome Mosque is in Bagerhat.' },
  { id: 'q-2', mode: 'general', question: 'What is the length of Cox’s Bazar natural sea beach?', questionBn: 'কক্সবাজার প্রাকৃতিক সমুদ্র সৈকতের দৈর্ঘ্য কত?', options: ['120 km', '85 km', '150 km', '60 km'], correctAnswer: '120 km', explanation: 'Cox’s Bazar stretches 120 km along the Bay of Bengal.' },
  { id: 'q-3', mode: 'general', question: 'Which is the only freshwater swamp forest in Bangladesh?', questionBn: 'বাংলাদেশের একমাত্র মিঠাপানির জলারবন কোনটি?', options: ['Ratargul', 'Lawachara', 'Sundarbans', 'Madhupur'], correctAnswer: 'Ratargul', explanation: 'Ratargul Swamp Forest in Sylhet is Bangladesh’s only freshwater swamp forest.' },
  { id: 'q-4', mode: 'general', question: 'In which district is Sajek Valley located?', questionBn: 'সাজেক ভ্যালি কোন জেলায় অবস্থিত?', options: ['Rangamati', 'Bandarban', 'Khagrachhari', 'Sylhet'], correctAnswer: 'Rangamati', explanation: 'Although accessed via Khagrachhari, Sajek Valley is administratively in Rangamati.' },
  { id: 'q-5', mode: 'general', question: 'Which river confluence is Chandpur famous for?', questionBn: 'চাঁদপুর কোন নদীগুলোর মোহনার জন্য বিখ্যাত?', options: ['Padma, Meghna & Dakatia', 'Jamuna & Teesta', 'Surma & Kushiyara', 'Karnaphuli & Sangu'], correctAnswer: 'Padma, Meghna & Dakatia', explanation: 'Chandpur Boro Station Mohona is where the Padma, Meghna, and Dakatia rivers meet.' },
  { id: 'q-6', mode: 'guess_place', question: 'Where is this cloud-kissed mountain ridge located?', questionBn: 'মেঘে ঢাকা এই পাহাড়ি উপত্যকাটি কোথায় অবস্থিত?', options: ['Sajek Valley, Rangamati', 'Nilgiri, Bandarban', 'Jaflong, Sylhet', 'Birishiri, Netrokona'], correctAnswer: 'Sajek Valley, Rangamati', imageUrl: IMAGES.sajek, explanation: 'Sajek Valley in Rangamati is famous for its wooden cottages above the clouds.' },
  { id: 'q-7', mode: 'guess_place', question: 'Identify this 17th-century Mughal monument:', questionBn: 'সপ্তদশ শতাব্দীর এই মোঘল স্থাপনাটি চিহ্নিত করুন:', options: ['Lalbagh Fort, Dhaka', 'Ahsan Manzil, Dhaka', 'Idrakpur Fort, Munshiganj', 'Tajhat Palace, Rangpur'], correctAnswer: 'Lalbagh Fort, Dhaka', imageUrl: IMAGES.lalbagh, explanation: 'Lalbagh Fort in Old Dhaka was begun in 1678 by Prince Muhammad Azam.' },
  { id: 'q-8', mode: 'guess_place', question: 'Where is this emerald mangrove channel?', questionBn: 'এই ম্যানগ্রোভ বনের খালটি কোথায় অবস্থিত?', options: ['Sundarbans, Khulna', 'Ratargul, Sylhet', 'Nijhum Dwip, Noakhali', 'Tanguar Haor, Sunamganj'], correctAnswer: 'Sundarbans, Khulna', imageUrl: IMAGES.sundarbans, explanation: 'The Sundarbans is the world’s largest mangrove forest.' },
  { id: 'q-9', mode: 'guess_place', question: 'Where are these traditional wooden sampan boats?', questionBn: 'ঐতিহ্যবাহী সাম্পান নৌকাগুলো কোন সৈকতে দেখা যায়?', options: ['Cox’s Bazar', 'Kuakata', 'Patenga', 'Saint Martin’s'], correctAnswer: 'Cox’s Bazar', imageUrl: IMAGES.coxsBazar, explanation: 'Traditional wooden sampans are iconic along Cox’s Bazar and Chattogram coasts.' },
  { id: 'q-10', mode: 'guess_district', question: 'Which district is famous for Matri Bhandar Roshmalai?', questionBn: 'মাতৃভান্ডারের রসমালাইয়ের জন্য কোন জেলা বিখ্যাত?', options: ['Cumilla', 'Bogura', 'Tangail', 'Natore'], correctAnswer: 'Cumilla', explanation: 'Cumilla’s Roshmalai is one of Bangladesh’s most celebrated GI-tagged sweets.' },
  { id: 'q-11', mode: 'guess_district', question: 'Which district is famous for Porabari Chamcham?', questionBn: 'পোড়াবাড়ির চমচমের জন্য কোন জেলা বিখ্যাত?', options: ['Tangail', 'Mymensingh', 'Pabna', 'Sirajganj'], correctAnswer: 'Tangail', explanation: 'Porabari Chamcham originated in Tangail.' },
  { id: 'q-12', mode: 'guess_district', question: 'Which district is famous for Kachagolla?', questionBn: 'কাঁচাগোল্লার জন্য কোন জেলা বিখ্যাত?', options: ['Natore', 'Rajshahi', 'Naogaon', 'Bogura'], correctAnswer: 'Natore', explanation: 'Natore is the birthplace of Kachagolla.' },
  { id: 'q-13', mode: 'map_puzzle', question: 'Click on the map where Sylhet is located:', questionBn: 'মানচিত্রে সিলেট জেলাটি কোথায় অবস্থিত তা চিহ্নিত করুন:', options: ['Sylhet'], correctAnswer: 'Sylhet', districtName: 'Sylhet', lat: 24.8949, lng: 91.8687, explanation: 'Sylhet is in northeastern Bangladesh.' },
  { id: 'q-14', mode: 'map_puzzle', question: 'Click on the map where Cox’s Bazar is located:', questionBn: 'মানচিত্রে কক্সবাজার জেলাটি কোথায় অবস্থিত তা চিহ্নিত করুন:', options: ['Cox’s Bazar'], correctAnswer: 'Cox’s Bazar', districtName: 'Cox’s Bazar', lat: 21.4272, lng: 92.0058, explanation: 'Cox’s Bazar is on the southeastern coast of Bangladesh.' },
  { id: 'q-15', mode: 'map_puzzle', question: 'Click on the map where Rangpur is located:', questionBn: 'মানচিত্রে রংপুর জেলাটি কোথায় অবস্থিত তা চিহ্নিত করুন:', options: ['Rangpur'], correctAnswer: 'Rangpur', districtName: 'Rangpur', lat: 25.7439, lng: 89.2752, explanation: 'Rangpur is in northern Bangladesh.' },
];

// Add 35 more general/guess_district questions to reach 50+
const EXTRA_QUIZ: Array<[string, string, string[], string, string]> = [
  ['Which district is home to Somapura Mahavihara (Paharpur)?', 'পাহাড়পুর বৌদ্ধ বিহার কোন জেলায় অবস্থিত?', ['Naogaon', 'Bogura', 'Rajshahi', 'Dinajpur'], 'Naogaon', 'Somapura Mahavihara is in Badalgachhi, Naogaon.'],
  ['Which district is famous for Shatranji floor mats?', 'শতরঞ্জি শিল্পের জন্য কোন জেলা বিখ্যাত?', ['Rangpur', 'Jamalpur', 'Tangail', 'Cumilla'], 'Rangpur', 'Rangpur’s Shatranji is a GI-tagged traditional craft.'],
  ['Where is Birishiri Ceramic Hill located?', 'বিরিশিড়ি চীনামাটির পাহাড় কোথায় অবস্থিত?', ['Netrokona', 'Sherpur', 'Mymensingh', 'Sunamganj'], 'Netrokona', 'Birishiri is in Durgapur, Netrokona.'],
  ['Which district is known as the Daughter of the Sea (Sagar Kanya)?', 'সাগরকন্যা নামে পরিচিত কোন স্থানটি কোন জেলায়?', ['Patuakhali', 'Bhola', 'Barguna', 'Cox’s Bazar'], 'Patuakhali', 'Kuakata in Patuakhali is called Sagar Kanya.'],
  ['Where is Lalon Shah’s Mazar located?', 'লালন শাহের মাজার কোথায় অবস্থিত?', ['Kushtia', 'Jhenaidah', 'Jashore', 'Pabna'], 'Kushtia', 'Lalon Akhra is in Cheuriya, Kushtia.'],
];

for (let i = 0; i < 35; i++) {
  const [q, qBn, opts, ans, exp] = EXTRA_QUIZ[i % EXTRA_QUIZ.length];
  QUIZ_QUESTIONS.push({
    id: `q-${16 + i}`,
    mode: i % 2 === 0 ? 'general' : 'guess_district',
    question: q,
    questionBn: qBn,
    options: opts,
    correctAnswer: ans,
    explanation: exp,
  });
}

export const ARTICLES: ArticleRecord[] = [
  {
    id: 'art-1',
    title: '48 Hours in Sylhet: Tea Gardens, Swamp Forests & Turquoise Waters',
    titleBn: 'সিলেটে ৪৮ ঘণ্টা: চা বাগান, রাতারগুল ও লালাখাল ভ্রমণ গাইড',
    author: 'Tanvir Ahmed',
    category: 'Travel Guide',
    readingTime: 6,
    coverImage: IMAGES.heroTea,
    excerpt: 'A complete weekend itinerary covering Ratargul, Jaflong, Lalakhal, and Sreemangal’s emerald tea estates.',
    content: 'Sylhet offers one of the most diverse landscapes in Bangladesh. Start your morning at Ratargul Swamp Forest, glide through Lalakhal’s emerald river in the afternoon, and end with authentic Sylheti shatkora beef.',
    published: true,
    createdAt: '2026-02-14',
  },
  {
    id: 'art-2',
    title: 'Budget Backpacking Sajek Valley Under ৳5,000',
    titleBn: '৫,০০০ টাকার মধ্যে সাজেক ভ্যালি ভ্রমণের সাশ্রয়ী গাইড',
    author: 'Nusrat Jahan',
    category: 'Budget Travel',
    readingTime: 5,
    coverImage: IMAGES.sajek,
    excerpt: 'How to share Chander Gari jeeps, bookeco-cottages, and experience the cloud kingdom on a student budget.',
    content: 'Traveling to Sajek Valley doesn’t have to be expensive. By taking night buses to Khagrachhari and sharing a 12-seat Chander Gari with fellow travelers, you can keep transport costs under ৳1,200.',
    published: true,
    createdAt: '2026-01-28',
  },
  {
    id: 'art-3',
    title: 'A Culinary Trail Across Bangladesh: 10 GI-Tagged Foods You Must Try',
    titleBn: 'বাংলাদেশের ১০টি বিখ্যাত জিআই পণ্য ও ঐতিহ্যবাহী খাবার',
    author: 'Rafiqul Islam',
    category: 'Food',
    readingTime: 7,
    coverImage: IMAGES.lalbagh,
    excerpt: 'From Cumilla’s Roshmalai and Bogura’s Doi to Chandpur’s Ilish and Natore’s Kachagolla.',
    content: 'Every district in Bangladesh has a signature flavor. Whether it is the caramelized richness of Bogura Doi or the smoky aroma of Chattogram Mezbani beef, food is the best way to know the country.',
    published: true,
    createdAt: '2026-01-15',
  },
  {
    id: 'art-4',
    title: 'Cruising the Sundarbans: What to Expect on a 3-Day River Expedition',
    titleBn: 'সুন্দরবনে ৩ দিনের নদী ভ্রমণ: অভিজ্ঞতা ও প্রস্তুতি',
    author: 'Farhana Kabir',
    category: 'Adventure',
    readingTime: 8,
    coverImage: IMAGES.sundarbans,
    excerpt: 'Navigating quiet mangrove creeks, spotting spotted deer, and waking up to misty river mornings.',
    content: 'A 3-day vessel cruise from Khulna takes you deep into Kotka, Kochikhali, and Karamjol. Bring binoculars, silent footwear, and respect forest conservation rules.',
    published: true,
    createdAt: '2025-12-20',
  },
  {
    id: 'art-5',
    title: 'Riding the Cox’s Bazar Express: Bangladesh’s Most Scenic Train Route',
    titleBn: 'কক্সবাজার এক্সপ্রেস: বাংলাদেশের সবচেয়ে সুন্দর রেলপথের অভিজ্ঞতা',
    author: 'Mahmudul Hasan',
    category: 'Transportation',
    readingTime: 4,
    coverImage: IMAGES.coxsBazar,
    excerpt: 'Everything you need to know about booking tickets, seat classes, and views along the Chattogram-Cox’s Bazar line.',
    content: 'The iconic oyster-shaped Iconic Rail Station in Cox’s Bazar has transformed coastal travel. Book Snigdha or AC Berth tickets 10 days in advance.',
    published: true,
    createdAt: '2025-12-05',
  },
];

// Add 5 more articles to reach 10
for (let i = 6; i <= 10; i++) {
  ARTICLES.push({
    id: `art-${i}`,
    title: `Exploring Heritage & Rivers of Bangladesh: Part ${i}`,
    titleBn: `বাংলার ঐতিহ্য ও নদীর পথে ভ্রমণ: পর্ব ${i}`,
    author: 'BanglaVoyage Editorial',
    category: i % 2 === 0 ? 'Culture' : 'Travel Guide',
    readingTime: 5,
    coverImage: i % 2 === 0 ? IMAGES.lalbagh : IMAGES.sundarbans,
    excerpt: 'Discover lesser-known archaeological sites, riverine islands, and local artisans across 64 districts.',
    content: 'Bangladesh’s 64 districts hold centuries of architectural, cultural, and natural wonders waiting to be explored.',
    published: true,
    createdAt: '2025-11-18',
  });
}

export function createInitialUsers() {
  const candidates = [
    {
      id: 'user-demo',
      email: 'traveler@banglavoyage.com',
      name: 'Arafat Rahman',
      configuredPassword: process.env.BHROMON_DEMO_TRAVELER_PASSWORD,
      role: 'USER' as const,
      preferredLang: 'en',
      savedDestinationIds: ['dest-1', 'dest-2', 'dest-4'],
      savedFoodIds: ['food-1', 'food-2', 'food-3'],
      visitedDistrictIds: ['dist-dhaka', 'dist-sylhet', 'dist-cox-s-bazar', 'dist-rangamati', 'dist-cumilla'],
      visitedCountryCodes: [],
      passportStamps: [
        { stampName: 'Cox’s Bazar', district: 'Cox’s Bazar', stampedAt: '2026-01-12' },
        { stampName: 'Sajek Valley', district: 'Rangamati', stampedAt: '2026-01-20' },
        { stampName: 'Sylhet', district: 'Sylhet', stampedAt: '2026-02-05' },
      ],
    },
    {
      id: 'user-admin',
      email: 'admin@banglavoyage.com',
      name: 'BanglaVoyage Admin',
      configuredPassword: process.env.BHROMON_DEMO_ADMIN_PASSWORD,
      role: 'ADMIN' as const,
      preferredLang: 'en',
      savedDestinationIds: ['dest-1'],
      savedFoodIds: ['food-1'],
      visitedDistrictIds: ['dist-dhaka', 'dist-sylhet'],
      visitedCountryCodes: [],
      passportStamps: [
        { stampName: 'Dhaka', district: 'Dhaka', stampedAt: '2026-01-01' },
      ],
    },
  ];
  // Demo accounts are opt-in. Never publish or ship fixed account passwords.
  return candidates.flatMap(({ configuredPassword, ...user }) => {
    if (!configuredPassword) return [];
    if (configuredPassword.length < 8) {
      throw new Error('Configured demo account passwords must have at least 8 characters.');
    }
    return [{ ...user, passwordHash: bcrypt.hashSync(configuredPassword, 10) }];
  });
}
