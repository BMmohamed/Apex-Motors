/* سيارات مؤقتة للتصميم: الصور من ويكيميديا كومنز، والأسعار والممشى تقديرية. بدّلها بسيارات المعرض قبل النشر.
   photos : صور السيارة بالترتيب، مثال ["photos/tucson-1.jpg", "photos/tucson-2.jpg"]. الأولى هي الرئيسية، وبدون صور بتظهر الرسمة.
   note   : (اختياري) وصف قصير بيظهر بصفحة السيارة، مثال note: "فل كامل، فتحة سقف بانوراما"
   km     : 0 يعني زيرو، وأي رقم فوق الصفر يعني كسر زيرو. الموقع بيكتب الحالة لحاله
   credit : اسم المصوّر والرخصة، إجباري لصور كومنز. صور المعرض ما بتحتاجه
   fresh  : (اختياري) true بتحط عليها "وصلت جديد" */
const TYPES = { sedan: "سيدان", suv: "جيب SUV", hatch: "هاتشباك", coupe: "كوبيه", pickup: "بك أب" };

const CARS = [
  { id: 1, make: "مرسيدس", model: "الفئة S", en: "Mercedes-Benz S-Class", year: 2027, type: "sedan", price: 152000, km: 0, fuel: "بنزين", gear: "أوتوماتيك", engine: "3000cc", color: "أبيض لؤلؤي", paint: "#e4e0d8", fresh: true,
    photos: ["photos/mercedes-s-class.jpg"], credit: { by: "Alexander Migl", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2026_Mercedes-Benz_V223_IMG_7632.jpg" } },
  { id: 2, make: "مرسيدس", model: "جي كلاس G 450 d", en: "Mercedes-Benz G-Class G450d", year: 2026, type: "suv", price: 185000, km: 0, fuel: "ديزل", gear: "أوتوماتيك", engine: "3000cc", color: "فضي", paint: "#b4b8bc",
    photos: ["photos/mercedes-g-class.jpg"], credit: { by: "Alexander-93", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_W465_450_d_DSC_0679.jpg" } },
  { id: 3, make: "رنج روفر", model: "SE P440e", en: "Land Rover Range Rover", year: 2026, type: "suv", price: 148000, km: 1200, fuel: "هايبرد", gear: "أوتوماتيك", engine: "3000cc", color: "بيج", paint: "#b9ab98",
    photos: ["photos/range-rover.jpg"], credit: { by: "Vauxford", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2022_Land_Rover_Range_Rover_SE_P440e_AWD_Automatic_3.0_Front.jpg" } },
  { id: 4, make: "لكزس", model: "LX 600", en: "Lexus LX600", year: 2026, type: "suv", price: 138000, km: 0, fuel: "بنزين", gear: "أوتوماتيك", engine: "3500cc", color: "أسود", paint: "#1d1d1f",
    photos: ["photos/lexus-lx600.jpg"], credit: { by: "Kevauto", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2023_Lexus_LX_600,_front_6.13.24.jpg" } },
  { id: 5, make: "تويوتا", model: "لاندكروزر 300 VX", en: "Toyota Land Cruiser J300", year: 2026, type: "suv", price: 112000, km: 0, fuel: "ديزل", gear: "أوتوماتيك", engine: "3300cc", color: "أبيض", paint: "#eceded",
    photos: ["photos/land-cruiser-300.jpg"], credit: { by: "LuvsMG481", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2024_Toyota_Land_Cruiser_J300_VX_front.jpg" } },
  { id: 6, make: "بي إم دبليو", model: "الفئة السابعة 740d", en: "BMW 7 Series 740d", year: 2026, type: "sedan", price: 118000, km: 1800, fuel: "ديزل", gear: "أوتوماتيك", engine: "3000cc", color: "أسود", paint: "#1d1d1f",
    photos: ["photos/bmw-740d.jpg"], credit: { by: "Alexander-93", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:BMW_G70_740d_1X7A7230.jpg" } },
  { id: 7, make: "بي إم دبليو", model: "M4 كومبتيشن", en: "BMW M4 Competition", year: 2026, type: "coupe", price: 98000, km: 2400, fuel: "بنزين", gear: "أوتوماتيك", engine: "3000cc", color: "أصفر", paint: "#c4d92e",
    photos: ["photos/bmw-m4.jpg"], credit: { by: "Vauxford", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2021_BMW_M4_Competition_Automatic_3.0_Front.jpg" } },
  { id: 8, make: "تويوتا", model: "هايلكس", en: "Toyota Hilux", year: 2026, type: "pickup", price: 45000, km: 0, fuel: "ديزل", gear: "أوتوماتيك", engine: "2400cc", color: "أبيض", paint: "#eceded",
    photos: ["photos/toyota-hilux.jpg"], credit: { by: "Andra Febrian", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2024_Toyota_Hilux_2.4_V_4x4_Crew_Cab_(Indonesia)_front_view.jpg" } },
  { id: 9, make: "هيونداي", model: "توسان", en: "Hyundai Tucson", year: 2026, type: "suv", price: 39500, km: 0, fuel: "هايبرد", gear: "أوتوماتيك", engine: "1600cc", color: "أبيض", paint: "#eceded",
    photos: ["photos/hyundai-tucson.jpg"], credit: { by: "M 93", license: "CC BY-SA 3.0 de", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/de/deed.en", page: "https://commons.wikimedia.org/wiki/File:Hyundai_Tucson_1.6_T-GDI_PHEV_Trend_(IV,_Facelift)_%E2%80%93_f_15022025.jpg" } },
  { id: 10, make: "كيا", model: "بيكانتو GT-Line", en: "Kia Picanto", year: 2026, type: "hatch", price: 17500, km: 0, fuel: "بنزين", gear: "عادي", engine: "1000cc", color: "رمادي", paint: "#77787a",
    photos: ["photos/kia-picanto.jpg"], credit: { by: "Vauxford", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:2022_Kia_Picanto_GT-Line_1.0_Front.jpg" } },
];
