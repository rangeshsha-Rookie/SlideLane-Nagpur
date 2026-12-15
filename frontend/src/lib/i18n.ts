export type Lang = "en" | "mr" | "hi";

export interface TranslationSet {
  appTitle: string;
  driverTab: string;
  verifierTab: string;
  municipalTab: string;
  staffMenu: string;
  scooter2W: string;
  car4W: string;
  express15m: string;
  pudo5m: string;
  navigateEntrance: string;
  parkHere: string;
  leaveSpot: string;
  fullReroute: string;
  details: string;
  rank1: string;
  demoBadge: string;
  offlineBanner: string;
  activeCheckIn: string;
  rateShieldTitle: string;
  rateShieldBody: string;
  walkBackCompass: string;
  reportIssueTitle: string;
  searchTimeQuestion: string;
  expandSearch: string;
  allFullTitle: string;
  uncertainBadge: string;
  verifiedBadge: string;
  remoteScreenedBadge: string;
  partnerBadge: string;
  shopkeeperMode: string;
  watchmanMode: string;
  nmcImpact: string;
  adminOps: string;
  qrStudio: string;
  exportCsv: string;
}

export const TRANSLATIONS: Record<Lang, TranslationSet> = {
  en: {
    appTitle: "SideLane Nagpur",
    driverTab: "Find Parking",
    verifierTab: "Shopkeeper / Watchman",
    municipalTab: "NMC & Admin",
    staffMenu: "Staff / NMC",
    scooter2W: "2W Scooter",
    car4W: "4W Car",
    express15m: "15m Express",
    pudo5m: "PUDO 5m",
    navigateEntrance: "Navigate Entrance",
    parkHere: "I Parked Here (+1)",
    leaveSpot: "Leaving Spot (-1)",
    fullReroute: "Full / Blocked → #2 Reroute",
    details: "Details",
    rank1: "RANK #1",
    demoBadge: "DEMO_MODE · Simulated/Screened",
    offlineBanner: "Offline Mode — Showing cached verified bays (live counts paused)",
    activeCheckIn: "Active Check-In",
    rateShieldTitle: "OFFICIAL NMC RATE SHIELD",
    rateShieldBody: "₹5 (2 hrs) • ₹10 Daily Cap • ₹100/mo Pass — NO EXTRA FEE",
    walkBackCompass: "Walk Back to My Vehicle",
    reportIssueTitle: "Report an Issue",
    searchTimeQuestion: "How long did you search?",
    expandSearch: "Expand Search to 800m",
    allFullTitle: "All 400m Side Lanes Full / Paused",
    uncertainBadge: "? Uncertain — Legal & Safe to Check",
    verifiedBadge: "Field Verified",
    remoteScreenedBadge: "Remote Screened",
    partnerBadge: "Track-B Partner",
    shopkeeperMode: "Shopkeeper Overflow Brake",
    watchmanMode: "Watchman Digital Pass",
    nmcImpact: "NMC Impact",
    adminOps: "Circuit-Breaker & Ops",
    qrStudio: "QR Poster Studio",
    exportCsv: "Export UTF-8 CSV",
  },
  mr: {
    appTitle: "साइडलेन नागपूर",
    driverTab: "पार्किंग शोधा",
    verifierTab: "दुकानदार / वॉचमन",
    municipalTab: "NMC व अ‍ॅडमिन",
    staffMenu: "स्टाफ / NMC",
    scooter2W: "2W दुचाकी",
    car4W: "4W कार",
    express15m: "15m एक्सप्रेस",
    pudo5m: "PUDO 5m",
    navigateEntrance: "प्रवेशद्वार दिशा पहा",
    parkHere: "मी येथे पार्क केले (+1)",
    leaveSpot: "जागा सोडत आहे (-1)",
    fullReroute: "फुल / बंद → #2 पर्यायी लेन",
    details: "तपशील",
    rank1: "क्रमांक #1",
    demoBadge: "डेमो मोड · सिम्युलेटेड डेटा",
    offlineBanner: "ऑफलाइन मोड — कॅश केलेली सुरक्षित पार्किंग दाखवत आहे",
    activeCheckIn: "सक्रिय चेक-इन",
    rateShieldTitle: "अधिकृत NMC दर संरक्षण",
    rateShieldBody: "₹5 (2 तास) • ₹10 दैनिक मर्यादा • ₹100/मासिक पास — अतिरिक्त शुल्क नाही",
    walkBackCompass: "वाहनाकडे परत जा",
    reportIssueTitle: "तक्रार नोंदवा",
    searchTimeQuestion: "पार्किंग शोधायला किती वेळ लागला?",
    expandSearch: "800m पर्यंत शोधा",
    allFullTitle: "जवळच्या सर्व साइड-लेन फुल आहेत",
    uncertainBadge: "? अनिश्चित — कायदेशीर व सुरक्षित",
    verifiedBadge: "फील्ड प्रमाणित",
    remoteScreenedBadge: "रिमोट तपासलेले",
    partnerBadge: "पार्टनर पार्किंग",
    shopkeeperMode: "दुकानदार ओव्हरफ्लो ब्रेक",
    watchmanMode: "वॉचमन डिजिटल पास",
    nmcImpact: "NMC प्रभाव",
    adminOps: "तक्रार व अडथळा नियंत्रण",
    qrStudio: "QR पोस्टर स्टुडिओ",
    exportCsv: "CSV डाउनलोड करा",
  },
  hi: {
    appTitle: "साइडलेन नागपुर",
    driverTab: "पार्किंग खोजें",
    verifierTab: "दुकानदार / वॉचमैन",
    municipalTab: "NMC और एडमिन",
    staffMenu: "स्टाफ / NMC",
    scooter2W: "2W स्कूटर",
    car4W: "4W कार",
    express15m: "15m एक्सप्रेस",
    pudo5m: "PUDO 5m",
    navigateEntrance: "प्रवेश मार्ग देखें",
    parkHere: "मैंने यहाँ पार्क किया (+1)",
    leaveSpot: "जगह खाली कर रहा हूँ (-1)",
    fullReroute: "फुल / बंद → #2 दूसरी लेन",
    details: "विवरण",
    rank1: "रैंक #1",
    demoBadge: "डेमो मोड · सिम्युलेटेड डेटा",
    offlineBanner: "ऑफलाइन मोड — कैश की गई सुरक्षित पार्किंग दिखाई जा रही है",
    activeCheckIn: "सक्रिय चेक-इन",
    rateShieldTitle: "अधिकृत NMC दर सुरक्षा",
    rateShieldBody: "₹5 (2 घंटे) • ₹10 दैनिक सीमा • ₹100/माह पास — कोई अतिरिक्त शुल्क नहीं",
    walkBackCompass: "वाहन तक वापस जाएं",
    reportIssueTitle: "समस्या रिपोर्ट करें",
    searchTimeQuestion: "पार्किंग खोजने में कितना समय लगा?",
    expandSearch: "800m तक खोज बढ़ाएं",
    allFullTitle: "पास की सभी साइड-लेन फुल हैं",
    uncertainBadge: "? अनिश्चित — कानूनी व सुरक्षित",
    verifiedBadge: "फील्ड सत्यापित",
    remoteScreenedBadge: "रिमोट जांचा गया",
    partnerBadge: "पार्टनर लॉट",
    shopkeeperMode: "दुकानदार ओवरफ्लो ब्रेक",
    watchmanMode: "वॉचमैन डिजिटल पास",
    nmcImpact: "NMC प्रभाव",
    adminOps: "शिकायत व सर्किट ब्रेकर",
    qrStudio: "QR पोस्टर स्टूडियो",
    exportCsv: "CSV एक्सपोर्ट करें",
  },
};
