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
  freeLaneShield: string;
  walkBackCompass: string;
  reportIssueTitle: string;
  searchTimeQuestion: string;
  expandSearch: string;
  allFullTitle: string;
  allFullBody: string;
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
  // Zones & Mobile Driver Map
  zoneSitLabel: string;
  zoneSitShort: string;
  zoneDhaLabel: string;
  zoneDhaShort: string;
  zoneSadLabel: string;
  zoneSadShort: string;
  sideLanesWord: string;
  withinWord: string;
  sheetShowMap: string;
  sheetAll: string;
  sheetMinimizedHint: string;
  sheetTapPinHint: string;
  swipeUpDetailsHint: string;
  backToAllLanes: string;
  loadingBayBtn: string;
  timeNow: string;
  timeMorning: string;
  timeDay: string;
  timeEvening: string;
  activeNowTag: string;
  loadingPill: string;
  flexPill: string;
  expressTimerTitle: string;
  expressAlertNow: string;
  expressAlertSoon: string;
  tripSavedBanner: string;
  overflowLotBadge: string;
  overflowLotNavigate: string;
  geofenceExitPrompt: string;
  geofenceStillParked: string;
  geofenceLeaveNow: string;
  nearMyGps: string;
  nearPrefix: string;
  outsideNagpurMsg: string;
  outsideNagpurHint: string;
  outsideNagpurToast: string;
  gpsLivePopup: string;
  checkedInToast: string;
  leftSpotToast: string;
  reroutedToast: string;
  satelliteBtn: string;
  streetBtn: string;
  landmarksBtn: string;
  nagpurZoneBtn: string;
  recenterAria: string;
  // Map pills
  pillFree: string;
  pillPartner: string;
  pillFull: string;
  pillFilling: string;
  pillExpress: string;
  pillUncertain: string;
  // Card metadata & tariffs
  sourceSupportedLegal: string;
  verifiedPublicKerb: string;
  ownerAuthorizedLegal: string;
  walkFromYou: string;
  walkToLabel: string;
  minAbbr: string;
  compact4wOk: string;
  all4wOk: string;
  compactWarningTitle: string;
  compactWarningBody: string;
  tariffSlab2h: string;
  tariffDailyCap: string;
  tariffMonthlyPass: string;
  shareBtn: string;
  scoreLabel: string;
  // Detail modal
  surveyAnglesTitle: string;
  entranceAngle: string;
  widthAngleLabel: string;
  eveningLightLabel: string;
  litOk: string;
  lightCheck: string;
  estimatedAvailability: string;
  entranceWalkLabel: string;
  minWalkLabel: string;
  estimatedWidthLabel: string;
  lightingProxyLabel: string;
  lightingLitText: string;
  lightingDayText: string;
  landmarksLabel: string;
  scheduleTitle: string;
  scheduleMorning: string;
  scheduleDay: string;
  scheduleEvening: string;
  shareWhatsappBtn: string;
  // Active parked view
  slabTimerTitle: string;
  leftLabel: string;
  slabAlertSoon: string;
  slabAlertNow: string;
  fullOrBlockedLabel: string;
  issueOvercharging: string;
  issueBlocked: string;
  issueDark: string;
  issueSignage: string;
  issueLoggedOnline: string;
  issueQuarantinedOnline: string;
  issueLoggedOffline: string;
  // Staff Auth & Verifier Portal
  partnerAccessTitle: string;
  officialAccessTitle: string;
  signInBtn: string;
  partnerSignupBtn: string;
  signOutBtn: string;
  signedInLabel: string;
  zoneScopeLabel: string;
  requestOnboardingBtn: string;
  assignedLaneLabel: string;
  landmarkPartnerBadge: string;
  landmarkPartnerHint: string;
  overflowBrakeTitle: string;
  autoSyncingBadge: string;
  brakeOpen: string;
  brakeFilling: string;
  brakeFull: string;
  brakeBlocked: string;
  watchmanPassTitle: string;
  ownerApprovedBadge: string;
  occupiedWord: string;
  freeWord: string;
  wheeler2Btn: string;
  wheeler4Btn: string;
  issuePassPrefix: string;
  passWord: string;
  vehicleExitBtn: string;
  totalPassesLabel: string;
  totalCollectedLabel: string;
  watchmanShareLabel: string;
  watchmanSyncHint: string;
  roleShopkeeper: string;
  roleWatchman: string;
  roleVerifier: string;
  roleAdmin: string;
  roleNmc: string;
  layersBtn: string;
  destinationLabel: string;
  searchAreaLabel: string;
  yourGpsLabel: string;
  gpsRemoteTag: string;
  gpsInCityTag: string;
  walkRingUnit: string;
  radiusQuickShort: string;
  radiusStdShort: string;
  radiusPeakShort: string;
  anchorGroupHubs: string;
  anchorGroupLandmarks: string;
  eveningLitTag: string;
  eveningCheckTag: string;
  tapStatusHint: string;
  switchAccountBtn: string;
  passesIssuedShort: string;
  collectedShort: string;
  share50Short: string;
  fit2wOnly: string;
  fitCompact4w: string;
  fitAll4wSuv: string;
  clearanceFits: string;
  clearanceCheck: string;
  clearanceNo: string;
  vehicleScooterShort: string;
  vehicleCompactShort: string;
  vehicleSuvShort: string;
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
    freeLaneShield: "₹0 NMC FREE LANE — DO NOT PAY CASH TO ANYONE",
    walkBackCompass: "Walk Back to My Vehicle",
    reportIssueTitle: "Report an Issue",
    searchTimeQuestion: "How long did you search?",
    expandSearch: "Expand Search to 800m",
    allFullTitle: "All 400m Side Lanes Full / Paused",
    allFullBody: "Nearby street bays are currently full or paused. Expand search radius or use multi-level overflow parking.",
    uncertainBadge: "? Uncertain — Legal & Safe to Check",
    verifiedBadge: "Field Verified",
    remoteScreenedBadge: "Remote Screened",
    partnerBadge: "Track-B Partner",
    shopkeeperMode: "Overflow Brake",
    watchmanMode: "Digital Pass",
    nmcImpact: "NMC Impact",
    adminOps: "Circuit-Breaker & Ops",
    qrStudio: "QR Poster Studio",
    exportCsv: "Export UTF-8 CSV",
    zoneSitLabel: "Sitabuldi (Main Rd / Modi No. 1-3)",
    zoneSitShort: "Sitabuldi (ZONE-SIT)",
    zoneDhaLabel: "Dharampeth (WHC Rd / Shankar Nagar)",
    zoneDhaShort: "Dharampeth (ZONE-DHA)",
    zoneSadLabel: "Sadar (Mount Rd / Mangalwari)",
    zoneSadShort: "Sadar (ZONE-SAD)",
    sideLanesWord: "Side-Lanes",
    withinWord: "within",
    sheetShowMap: "Map",
    sheetAll: "All",
    sheetMinimizedHint: "Drag up or tap a pin to preview",
    sheetTapPinHint: "Tap Details for photos & landmarks",
    swipeUpDetailsHint: "Swipe up for clearance, timings & landmarks ↑",
    backToAllLanes: "All lanes",
    loadingBayBtn: "Loading / Zepto",
    timeNow: "Now",
    timeMorning: "08:30 AM",
    timeDay: "02:00 PM",
    timeEvening: "07:30 PM",
    activeNowTag: "Active Now",
    loadingPill: "Loading Bay",
    flexPill: "Flex-Zone",
    expressTimerTitle: "15-Min Express Quick-Stop Timer",
    expressAlertNow: "12 min passed! Please exit bay within 3 mins.",
    expressAlertSoon: "15-min Express active • Reminder triggers at 12 min",
    tripSavedBanner: "Trip Saved: {min}m parked at {name} • ₹5 NMC Official Rate",
    overflowLotBadge: "Off-Street Overflow Fallback",
    overflowLotNavigate: "Navigate to Overflow Lot",
    geofenceExitPrompt: "Moved >150m from {name} — Leaving Spot (-1)?",
    geofenceStillParked: "Still Parked",
    geofenceLeaveNow: "Yes, Leaving Spot (-1)",
    nearMyGps: "Near My GPS",
    nearPrefix: "Near",
    outsideNagpurMsg: "Outside Nagpur (~{km} km) • Viewing parking in",
    outsideNagpurHint: "Tap Navigate Entrance for turn-by-turn directions from your city.",
    outsideNagpurToast: "Your GPS is ~{km} km outside Nagpur. Map stays on {zone} — tap Navigate for directions.",
    gpsLivePopup: "Your Live Location",
    checkedInToast: "Checked in at {name}. NMC Rate Shield active.",
    leftSpotToast: "Spot freed (-1). Thank you for helping the next driver!",
    reroutedToast: "Rerouted away from {name} — showing next best side-lane.",
    satelliteBtn: "Satellite",
    streetBtn: "Street",
    landmarksBtn: "Landmarks",
    nagpurZoneBtn: "Nagpur Zone",
    recenterAria: "Re-center on live location",
    pillFree: "P ₹5 · Open",
    pillPartner: "P ₹10 Partner",
    pillFull: "Full",
    pillFilling: "Filling",
    pillExpress: "15m Express",
    pillUncertain: "? Uncertain",
    sourceSupportedLegal: "Source Supported Legal",
    verifiedPublicKerb: "Verified Public Kerb",
    ownerAuthorizedLegal: "Owner Authorized",
    walkFromYou: "Walk from you",
    walkToLabel: "Walk to",
    minAbbr: "min",
    compact4wOk: "Compact 4W / 2W",
    all4wOk: "All 4W / SUV OK",
    compactWarningTitle: "Compact 4W / Hatchback Only (No Large SUV)",
    compactWarningBody: "Lane width (~{w}m) is tight for wide SUVs. Verify turning clearance at entrance.",
    tariffSlab2h: "₹5 / 2 hrs",
    tariffDailyCap: "₹10 Daily Cap",
    tariffMonthlyPass: "₹100/mo Pass",
    shareBtn: "Share",
    scoreLabel: "Score",
    surveyAnglesTitle: "Field Survey Angles (Entrance • Side View • Lighting)",
    entranceAngle: "Entrance",
    widthAngleLabel: "Width",
    eveningLightLabel: "Evening Light",
    litOk: "Lit OK",
    lightCheck: "Check",
    estimatedAvailability: "Estimated Availability",
    entranceWalkLabel: "Entrance Walk",
    minWalkLabel: "min walk",
    estimatedWidthLabel: "Estimated Usable Width",
    lightingProxyLabel: "Lighting Proxy",
    lightingLitText: "Lit Street (Hospital / Market Hub)",
    lightingDayText: "Daytime Screened",
    landmarksLabel: "Nearby Landmarks",
    scheduleTitle: "24-Hour Kerb & Flex-Zone Schedule",
    scheduleMorning: "07:00–10:30 AM: Shop Loading / PUDO",
    scheduleDay: "10:30 AM–05:30 PM: Public 2W + Compact 4W (₹5 / 2 hrs)",
    scheduleEvening: "05:30–10:30 PM: Peak Market 2W + 15m Express",
    shareWhatsappBtn: "Share Entrance via WhatsApp",
    slabTimerTitle: "2-Hr NMC Slab Timer",
    leftLabel: "left",
    slabAlertSoon: "Alerts at 1h 45m before next ₹10 slab",
    slabAlertNow: "Alert: Approaching 2-hr ₹10 slab escalation!",
    fullOrBlockedLabel: "Full or Blocked?",
    issueOvercharging: "Unauthorized Fee",
    issueBlocked: "Blocked / Full",
    issueDark: "Unsafe / Dark",
    issueSignage: "Wrong Signage",
    issueLoggedOnline: "{label} logged — thank you for keeping SideLane accurate.",
    issueQuarantinedOnline: "{label} logged — lane auto-quarantined for 2h.",
    issueLoggedOffline: "{label} saved locally (offline).",
    partnerAccessTitle: "Shopkeeper & Watchman Access (Sign In / Partner Sign Up)",
    officialAccessTitle: "Official NMC Staff & Auditor Sign-In (RBAC)",
    signInBtn: "Sign In",
    partnerSignupBtn: "Partner Sign Up",
    signOutBtn: "Sign Out",
    signedInLabel: "Signed In",
    zoneScopeLabel: "Zone Scope",
    requestOnboardingBtn: "Request Onboarding",
    assignedLaneLabel: "Assigned Side-Lane / Compound",
    landmarkPartnerBadge: "Landmark Partner",
    landmarkPartnerHint: "Your shop name appears as landmark on driver cards",
    overflowBrakeTitle: "2-Second Overflow Brake",
    autoSyncingBadge: "Auto-syncing",
    brakeOpen: "OPEN — Space Available",
    brakeFilling: "FILLING — Few Spots Left",
    brakeFull: "FULL — Stop Sending",
    brakeBlocked: "BLOCKED — Pause 2 Hrs",
    watchmanPassTitle: "Track-B Watchman Digital Pass",
    ownerApprovedBadge: "Owner Approved (6–10 PM)",
    occupiedWord: "Occupied",
    freeWord: "Free",
    wheeler2Btn: "₹5 (2-Wheeler)",
    wheeler4Btn: "₹10 (4-Wheeler)",
    issuePassPrefix: "+1 Issue",
    passWord: "Pass",
    vehicleExitBtn: "-1 Vehicle Exit",
    totalPassesLabel: "Total Passes (Live DB)",
    totalCollectedLabel: "Total Collected",
    watchmanShareLabel: "Watchman Share (50%)",
    watchmanSyncHint: "Every +1 Pass posts a real-time CHECK_IN event (120m TTL) and updates live occupancy on driver maps.",
    roleShopkeeper: "Shopkeeper",
    roleWatchman: "Watchman",
    roleVerifier: "Verifier",
    roleAdmin: "Admin",
    roleNmc: "NMC Official",
    layersBtn: "Layers",
    destinationLabel: "Destination",
    searchAreaLabel: "Search Area",
    yourGpsLabel: "Your GPS",
    gpsRemoteTag: "~{km} km away",
    gpsInCityTag: "In Nagpur",
    walkRingUnit: "walk ring",
    radiusQuickShort: "250m Quick",
    radiusStdShort: "650m Std",
    radiusPeakShort: "1km Peak",
    anchorGroupHubs: "Nagpur Pilot Zones",
    anchorGroupLandmarks: "Key Metro & Market Anchors",
    eveningLitTag: "Evening Lit OK",
    eveningCheckTag: "Night Audit Pending",
    tapStatusHint: "Tap live lane status to guide nearby drivers",
    switchAccountBtn: "Switch",
    passesIssuedShort: "Passes Issued",
    collectedShort: "Collected",
    share50Short: "Your 50% Share",
    fit2wOnly: "2W Only",
    fitCompact4w: "Compact 4W",
    fitAll4wSuv: "Wide 4W / SUV OK",
    clearanceFits: "Fits",
    clearanceCheck: "Check",
    clearanceNo: "2W Only",
    vehicleScooterShort: "2W Scooter",
    vehicleCompactShort: "Compact 4W",
    vehicleSuvShort: "Large SUV",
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
    pudo5m: "5m पिक-ड्रॉप",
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
    freeLaneShield: "₹0 NMC मोफत लेन — कोणालाही रोख पैसे देऊ नका",
    walkBackCompass: "वाहनाकडे परत जा",
    reportIssueTitle: "तक्रार नोंदवा",
    searchTimeQuestion: "पार्किंग शोधायला किती वेळ लागला?",
    expandSearch: "800m पर्यंत शोधा",
    allFullTitle: "जवळच्या सर्व साइड-लेन फुल आहेत",
    allFullBody: "जवळच्या गल्लीतील जागा सध्या भरलेल्या किंवा बंद आहेत. शोध अंतर वाढवा.",
    uncertainBadge: "? अनिश्चित — कायदेशीर व सुरक्षित",
    verifiedBadge: "फील्ड प्रमाणित",
    remoteScreenedBadge: "रिमोट तपासलेले",
    partnerBadge: "पार्टनर पार्किंग",
    shopkeeperMode: "ओव्हरफ्लो ब्रेक",
    watchmanMode: "डिजिटल पास",
    nmcImpact: "NMC प्रभाव",
    adminOps: "तक्रार व अडथळा नियंत्रण",
    qrStudio: "QR पोस्टर स्टुडिओ",
    exportCsv: "CSV डाउनलोड करा",
    zoneSitLabel: "सीताबर्डी (मेन रोड / मोदी नं. 1-3)",
    zoneSitShort: "सीताबर्डी (ZONE-SIT)",
    zoneDhaLabel: "धरमपेठ (WHC रोड / शंकर नगर)",
    zoneDhaShort: "धरमपेठ (ZONE-DHA)",
    zoneSadLabel: "सदर (माउंट रोड / मंगळवारी)",
    zoneSadShort: "सदर (ZONE-SAD)",
    sideLanesWord: "साइड-लेन",
    withinWord: "परिसरात",
    sheetShowMap: "नकाशा",
    sheetAll: "सर्व",
    sheetMinimizedHint: "वर ओढा किंवा पिनवर टॅप करा",
    sheetTapPinHint: "फोटो व खूणांसाठी तपशील पहा",
    swipeUpDetailsHint: "वाहन जागा, वेळा व खुणांसाठी वर ओढा ↑",
    backToAllLanes: "सर्व लेन",
    loadingBayBtn: "लोडिंग / झेप्टो",
    timeNow: "आत्ता",
    timeMorning: "०८:३० स.",
    timeDay: "०२:०० दु.",
    timeEvening: "०७:३० सं.",
    activeNowTag: "सध्या सुरू",
    loadingPill: "लोडिंग बे",
    flexPill: "फ्लेक्स-झोन",
    expressTimerTitle: "१५ मिनिटे एक्सप्रेस टायमर",
    expressAlertNow: "१२ मिनिटे पूर्ण! ३ मिनिटांत जागा सोडा.",
    expressAlertSoon: "१५ मिनिटे एक्सप्रेस सुरू • १२व्या मिनिटाला सूचना",
    tripSavedBanner: "ट्रिप जतन: {name} येथे {min} मि. • ₹५ अधिकृत NMC दर",
    overflowLotBadge: "ऑफ-स्ट्रीट पर्याय",
    overflowLotNavigate: "ओव्हरफ्लो लॉट दिशेने जा",
    geofenceExitPrompt: "{name} पासून >150m दूर गेलात — जागा सोडत आहात (-1)?",
    geofenceStillParked: "अजून पार्क आहे",
    geofenceLeaveNow: "होय, जागा सोडली (-1)",
    nearMyGps: "माझ्या GPS जवळ",
    nearPrefix: "जवळ",
    outsideNagpurMsg: "नागपूरबाहेर (~{km} km) • पार्किंग पहा:",
    outsideNagpurHint: "दिशेसाठी 'प्रवेशद्वार दिशा पहा' दाबा.",
    outsideNagpurToast: "तुमचे GPS नागपूरपासून ~{km} km दूर आहे. नकाशा {zone} वर राहील — दिशेसाठी 'प्रवेशद्वार' दाबा.",
    gpsLivePopup: "तुमचे थेट ठिकाण",
    checkedInToast: "{name} येथे चेक-इन झाले. NMC दर संरक्षण सुरू.",
    leftSpotToast: "जागा मोकळी केली (-1). पुढील चालकासाठी मदत केल्याबद्दल धन्यवाद!",
    reroutedToast: "{name} टाळून पुढील सर्वोत्तम साइड-लेन दाखवत आहे.",
    satelliteBtn: "सॅटेलाइट",
    streetBtn: "रस्ता",
    landmarksBtn: "प्रमुख खूणा",
    nagpurZoneBtn: "नागपूर झोन",
    recenterAria: "थेट स्थानावर केंद्रित करा",
    pillFree: "P ₹5 · मोकळे",
    pillPartner: "P ₹10 पार्टनर",
    pillFull: "फुल",
    pillFilling: "भरत आहे",
    pillExpress: "15m एक्सप्रेस",
    pillUncertain: "? अनिश्चित",
    sourceSupportedLegal: "अधिकृत कायदेशीर नोंद",
    verifiedPublicKerb: "प्रमाणित सार्वजनिक पार्किंग",
    ownerAuthorizedLegal: "मालक संमत जागा",
    walkFromYou: "तुमच्यापासून अंतर",
    walkToLabel: "पायी अंतर",
    minAbbr: "मिनिटे",
    compact4wOk: "कॉम्पॅक्ट 4W / 2W",
    all4wOk: "सर्व 4W / SUV चालेल",
    compactWarningTitle: "फक्त कॉम्पॅक्ट 4W / हॅचबॅक (मोठ्या SUV नाही)",
    compactWarningBody: "गल्लीची रुंदी (~{w}m) मोठ्या SUV साठी अरुंद आहे. वळताना जागा तपासा.",
    tariffSlab2h: "₹5 / 2 तास",
    tariffDailyCap: "₹10 कमाल दैनिक",
    tariffMonthlyPass: "₹100/मासिक पास",
    shareBtn: "शेअर",
    scoreLabel: "गुण",
    surveyAnglesTitle: "फील्ड सर्वेक्षण कोन (प्रवेश • बाजू • प्रकाश)",
    entranceAngle: "प्रवेशद्वार",
    widthAngleLabel: "रुंदी",
    eveningLightLabel: "रात्रीचा प्रकाश",
    litOk: "उजेड ठीक",
    lightCheck: "तपासा",
    estimatedAvailability: "अंदाजित उपलब्धता",
    entranceWalkLabel: "प्रवेशद्वारापर्यंत पायी",
    minWalkLabel: "मिनिटे पायी",
    estimatedWidthLabel: "अंदाजित वापरण्यायोग्य रुंदी",
    lightingProxyLabel: "प्रकाश स्थिती",
    lightingLitText: "प्रकाशित रस्ता (बाजार / रुग्णालय क्षेत्र)",
    lightingDayText: "दिवसा तपासलेले",
    landmarksLabel: "जवळचे प्रमुख ठिकाण",
    scheduleTitle: "24-तास कर्ब आणि फ्लेक्स-झोन वेळापत्रक",
    scheduleMorning: "सकाळी 07:00–10:30: दुकान माल / PUDO",
    scheduleDay: "सकाळी 10:30–सायं 05:30: 2W + कॉम्पॅक्ट 4W (₹5 / 2 तास)",
    scheduleEvening: "सायं 05:30–रात्री 10:30: गर्दीची वेळ 2W + 15m एक्सप्रेस",
    shareWhatsappBtn: "WhatsApp वर प्रवेश मार्ग शेअर करा",
    slabTimerTitle: "2-तास NMC स्लॅब टायमर",
    leftLabel: "शिल्लक",
    slabAlertSoon: "पुढील ₹10 स्लॅबपूर्वी 1 तास 45 मिनिटांनी अलर्ट",
    slabAlertNow: "सावधान: 2 तास पूर्ण होत आहेत (पुढील ₹10 स्लॅब)!",
    fullOrBlockedLabel: "फुल किंवा बंद आहे?",
    issueOvercharging: "अवाजवी शुल्क",
    issueBlocked: "रस्ता बंद / फुल",
    issueDark: "असुरक्षित / अंधार",
    issueSignage: "चुकीचे फलक",
    issueLoggedOnline: "{label} नोंदवले गेले — साइडलेन अचूक ठेवल्याबद्दल धन्यवाद.",
    issueQuarantinedOnline: "{label} नोंदवले — ही लेन 2 तासांसाठी तात्पुरती बंद केली आहे.",
    issueLoggedOffline: "{label} ऑफलाइन जतन केले.",
    partnerAccessTitle: "दुकानदार व वॉचमन प्रवेश (साइन इन / नोंदणी)",
    officialAccessTitle: "अधिकृत NMC कर्मचारी व ऑडिटर लॉगिन (RBAC)",
    signInBtn: "साइन इन",
    partnerSignupBtn: "पार्टनर नोंदणी",
    signOutBtn: "साइन आउट",
    signedInLabel: "लॉगिन",
    zoneScopeLabel: "झोन",
    requestOnboardingBtn: "नोंदणी विनंती पाठवा",
    assignedLaneLabel: "नेमलेली साइड-लेन / आवारात जागा",
    landmarkPartnerBadge: "लँडमार्क पार्टनर",
    landmarkPartnerHint: "तुमच्या दुकानाचे नाव ड्रायव्हर कार्डवर खूण म्हणून दिसते",
    overflowBrakeTitle: "2-सेकंद ओव्हरफ्लो ब्रेक",
    autoSyncingBadge: "ऑटो-सिंक सुरू",
    brakeOpen: "मोकळी — जागा उपलब्ध आहे",
    brakeFilling: "भरत आहे — मोजक्या जागा शिल्लक",
    brakeFull: "फुल — गाड्या पाठवणे थांबवा",
    brakeBlocked: "बंद — 2 तास थांबवा",
    watchmanPassTitle: "ट्रॅक-B वॉचमन डिजिटल पास",
    ownerApprovedBadge: "मालक संमती (सायं 6–10)",
    occupiedWord: "व्यापलेल्या",
    freeWord: "रिकाम्या",
    wheeler2Btn: "₹5 (दुचाकी)",
    wheeler4Btn: "₹10 (चारचाकी)",
    issuePassPrefix: "+1 द्या",
    passWord: "पास",
    vehicleExitBtn: "-1 वाहन बाहेर पडले",
    totalPassesLabel: "एकूण पास (लाइव्ह DB)",
    totalCollectedLabel: "एकूण जमा",
    watchmanShareLabel: "वॉचमन हिस्सा (50%)",
    watchmanSyncHint: "प्रत्येक +1 पास तात्काळ थेट नकाशावर उपलब्धता अपडेट करतो.",
    roleShopkeeper: "दुकानदार",
    roleWatchman: "वॉचमन",
    roleVerifier: "तपासणीस",
    roleAdmin: "अ‍ॅडमिन",
    roleNmc: "NMC अधिकारी",
    layersBtn: "लेयर्स",
    destinationLabel: "लक्ष्य",
    searchAreaLabel: "शोध क्षेत्र",
    yourGpsLabel: "तुमचे GPS",
    gpsRemoteTag: "~{km} km दूर",
    gpsInCityTag: "नागपूरमध्ये",
    walkRingUnit: "परिसर",
    radiusQuickShort: "250m झटपट",
    radiusStdShort: "650m सामान्य",
    radiusPeakShort: "1km गर्दी",
    anchorGroupHubs: "नागपूर पायलट झोन",
    anchorGroupLandmarks: "प्रमुख मेट्रो व बाजार ठिकाणे",
    eveningLitTag: "रात्री प्रकाश ठीक",
    eveningCheckTag: "रात्री तपासणी बाकी",
    tapStatusHint: "जवळच्या चालकांना दिशा देण्यासाठी स्थिती निवडा",
    switchAccountBtn: "बदला",
    passesIssuedShort: "दिलेले पास",
    collectedShort: "जमा रक्कम",
    share50Short: "तुमचा 50% हिस्सा",
    fit2wOnly: "फक्त 2W",
    fitCompact4w: "कॉम्पॅक्ट 4W",
    fitAll4wSuv: "सर्व 4W / SUV",
    clearanceFits: "योग्य",
    clearanceCheck: "तपासा",
    clearanceNo: "फक्त 2W",
    vehicleScooterShort: "2W दुचाकी",
    vehicleCompactShort: "कॉम्पॅक्ट 4W",
    vehicleSuvShort: "मोठी SUV",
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
    pudo5m: "5m पिक-ड्रॉप",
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
    freeLaneShield: "₹0 NMC मुफ़्त लेन — किसी को भी नकद पैसे न दें",
    walkBackCompass: "वाहन तक वापस जाएं",
    reportIssueTitle: "समस्या रिपोर्ट करें",
    searchTimeQuestion: "पार्किंग खोजने में कितना समय लगा?",
    expandSearch: "800m तक खोज बढ़ाएं",
    allFullTitle: "पास की सभी साइड-लेन फुल हैं",
    allFullBody: "आस-पास की गलियां अभी भरी या बंद हैं। खोज की दूरी बढ़ाएं।",
    uncertainBadge: "? अनिश्चित — कानूनी व सुरक्षित",
    verifiedBadge: "फील्ड सत्यापित",
    remoteScreenedBadge: "रिमोट जांचा गया",
    partnerBadge: "पार्टनर लॉट",
    shopkeeperMode: "ओवरफ्लो ब्रेक",
    watchmanMode: "डिजिटल पास",
    nmcImpact: "NMC प्रभाव",
    adminOps: "शिकायत व सर्किट ब्रेकर",
    qrStudio: "QR पोस्टर स्टूडियो",
    exportCsv: "CSV एक्सपोर्ट करें",
    zoneSitLabel: "सीताबर्डी (मेन रोड / मोदी नं. 1-3)",
    zoneSitShort: "सीताबर्डी (ZONE-SIT)",
    zoneDhaLabel: "धरमपेठ (WHC रोड / शंकर नगर)",
    zoneDhaShort: "धरमपेठ (ZONE-DHA)",
    zoneSadLabel: "सदर (माउंट रोड / मंगलवारी)",
    zoneSadShort: "सदर (ZONE-SAD)",
    sideLanesWord: "साइड-लेन",
    withinWord: "के भीतर",
    sheetShowMap: "नक्शा",
    sheetAll: "सभी",
    sheetMinimizedHint: "ऊपर खींचें या पिन पर टैप करें",
    sheetTapPinHint: "फ़ोटो और निशान देखने के लिए विवरण दबाएं",
    swipeUpDetailsHint: "वाहन फिट, समय और निशान के लिए ऊपर खींचें ↑",
    backToAllLanes: "सभी लेन",
    loadingBayBtn: "लोडिंग / ज़ेप्टो",
    timeNow: "अभी",
    timeMorning: "08:30 सुबह",
    timeDay: "02:00 दोपहर",
    timeEvening: "07:30 शाम",
    activeNowTag: "अभी सक्रिय",
    loadingPill: "लोडिंग बे",
    flexPill: "फ्लेक्स-ज़ोन",
    expressTimerTitle: "15-मिनट एक्सप्रेस टाइमर",
    expressAlertNow: "12 मिनट पूरे! 3 मिनट में जगह खाली करें।",
    expressAlertSoon: "15-मिनट एक्सप्रेस चालू • 12 मिनट पर अलर्ट",
    tripSavedBanner: "ट्रिप सेव्ड: {name} पर {min} मि. • ₹5 आधिकारिक NMC दर",
    overflowLotBadge: "ऑफ़-स्ट्रीट ओवरफ़्लो विकल्प",
    overflowLotNavigate: "ओवरफ़्लो लॉट का रास्ता देखें",
    geofenceExitPrompt: "{name} से >150m दूर आ गए — क्या जगह खाली कर दी (-1)?",
    geofenceStillParked: "अभी पार्क है",
    geofenceLeaveNow: "हाँ, खाली कर दी (-1)",
    nearMyGps: "मेरे GPS के पास",
    nearPrefix: "पास",
    outsideNagpurMsg: "नागपुर से बाहर (~{km} km) • पार्किंग:",
    outsideNagpurHint: "रास्ते के लिए 'प्रवेश मार्ग देखें' दबाएं।",
    outsideNagpurToast: "आपका GPS नागपुर से ~{km} km बाहर है। मैप {zone} पर रहेगा — रास्ते के लिए 'प्रवेश मार्ग' दबाएं।",
    gpsLivePopup: "आपकी लाइव लोकेशन",
    checkedInToast: "{name} पर चेक-इन हो गया। NMC दर सुरक्षा चालू।",
    leftSpotToast: "जगह खाली हुई (-1)। अगले ड्राइवर की मदद के लिए धन्यवाद!",
    reroutedToast: "{name} छोड़कर अगली सबसे अच्छी साइड-लेन दिखाई जा रही है।",
    satelliteBtn: "सैटेलाइट",
    streetBtn: "सड़क",
    landmarksBtn: "प्रमुख स्थान",
    nagpurZoneBtn: "नागपुर ज़ोन",
    recenterAria: "लाइव लोकेशन पर लाएं",
    pillFree: "P ₹5 · खाली",
    pillPartner: "P ₹10 पार्टनर",
    pillFull: "फुल",
    pillFilling: "भर रहा है",
    pillExpress: "15m एक्सप्रेस",
    pillUncertain: "? अनिश्चित",
    sourceSupportedLegal: "अधिकृत कानूनी स्थान",
    verifiedPublicKerb: "सत्यापित सार्वजनिक पार्किंग",
    ownerAuthorizedLegal: "मालिक द्वारा स्वीकृत",
    walkFromYou: "आपसे पैदल दूरी",
    walkToLabel: "पैदल दूरी",
    minAbbr: "मिनट",
    compact4wOk: "कॉम्पैक्ट 4W / 2W",
    all4wOk: "सभी 4W / SUV ठीक",
    compactWarningTitle: "केवल कॉम्पैक्ट 4W / हैचबैक (बड़ी SUV नहीं)",
    compactWarningBody: "गली की चौड़ाई (~{w}m) बड़ी SUV के लिए तंग है। मोड़ की जगह जांच लें।",
    tariffSlab2h: "₹5 / 2 घंटे",
    tariffDailyCap: "₹10 दैनिक सीमा",
    tariffMonthlyPass: "₹100/माह पास",
    shareBtn: "शेयर",
    scoreLabel: "स्कोर",
    surveyAnglesTitle: "फ़ील्ड सर्वे कोण (प्रवेश • साइड • रोशनी)",
    entranceAngle: "प्रवेश द्वार",
    widthAngleLabel: "चौड़ाई",
    eveningLightLabel: "शाम की रोशनी",
    litOk: "रोशनी ठीक",
    lightCheck: "जाँचें",
    estimatedAvailability: "अनुमानित उपलब्धता",
    entranceWalkLabel: "प्रवेश तक पैदल",
    minWalkLabel: "मिनट पैदल",
    estimatedWidthLabel: "अनुमानित उपयोगी चौड़ाई",
    lightingProxyLabel: "रोशनी की स्थिति",
    lightingLitText: "रोशनी वाली सड़क (बाज़ार / अस्पताल क्षेत्र)",
    lightingDayText: "दिन में जाँचा गया",
    landmarksLabel: "नज़दीकी प्रमुख स्थान",
    scheduleTitle: "24-घंटे कर्ब और फ्लेक्स-ज़ोन समय",
    scheduleMorning: "सुबह 07:00–10:30: दुकान लोडिंग / PUDO",
    scheduleDay: "सुबह 10:30–शाम 05:30: पब्लिक 2W + कॉम्पैक्ट 4W (₹5 / 2 घंटे)",
    scheduleEvening: "शाम 05:30–रात 10:30: पीक बाज़ार 2W + 15m एक्सप्रेस",
    shareWhatsappBtn: "WhatsApp पर प्रवेश मार्ग शेयर करें",
    slabTimerTitle: "2-घंटे NMC स्लैब टाइमर",
    leftLabel: "शेष",
    slabAlertSoon: "अगले ₹10 स्लैब से पहले 1 घंटा 45 मिनट पर अलर्ट",
    slabAlertNow: "चेतावनी: 2 घंटे पूरे होने वाले हैं (अगला ₹10 स्लैब)!",
    fullOrBlockedLabel: "फुल या बंद है?",
    issueOvercharging: "अतिरिक्त शुल्क",
    issueBlocked: "रास्ता बंद / फुल",
    issueDark: "असुरक्षित / अंधेरा",
    issueSignage: "गलत बोर्ड",
    issueLoggedOnline: "{label} दर्ज किया गया — साइडलेन को सटीक रखने के लिए धन्यवाद।",
    issueQuarantinedOnline: "{label} दर्ज — यह लेन 2 घंटे के लिए अस्थायी रूप से रोकी गई है।",
    issueLoggedOffline: "{label} ऑफलाइन सेव किया गया।",
    partnerAccessTitle: "दुकानदार और वॉचमैन लॉगिन / पार्टनर पंजीकरण",
    officialAccessTitle: "अधिकृत NMC स्टाफ व ऑडिटर लॉगिन (RBAC)",
    signInBtn: "साइन इन",
    partnerSignupBtn: "पार्टनर साइन अप",
    signOutBtn: "साइन आउट",
    signedInLabel: "लॉगिन",
    zoneScopeLabel: "ज़ोन",
    requestOnboardingBtn: "पंजीकरण अनुरोध भेजें",
    assignedLaneLabel: "आवंटित साइड-लेन / परिसर",
    landmarkPartnerBadge: "लैंडमार्क पार्टनर",
    landmarkPartnerHint: "आपकी दुकान का नाम ड्राइवर कार्ड पर निशान के रूप में दिखता है",
    overflowBrakeTitle: "2-सेकंड ओवरफ्लो ब्रेक",
    autoSyncingBadge: "ऑटो-सिंक चालू",
    brakeOpen: "खाली — पार्किंग जगह उपलब्ध है",
    brakeFilling: "भर रहा है — कुछ जगहें बाकी",
    brakeFull: "फुल — वाहन भेजना रोकें",
    brakeBlocked: "बंद — 2 घंटे रोकें",
    watchmanPassTitle: "ट्रैक-B वॉचमैन डिजिटल पास",
    ownerApprovedBadge: "मालिक स्वीकृत (शाम 6–10)",
    occupiedWord: "भरी हुई",
    freeWord: "खाली",
    wheeler2Btn: "₹5 (दोपहिया)",
    wheeler4Btn: "₹10 (चौपहिया)",
    issuePassPrefix: "+1 जारी करें",
    passWord: "पास",
    vehicleExitBtn: "-1 वाहन बाहर निकला",
    totalPassesLabel: "कुल पास (लाइव DB)",
    totalCollectedLabel: "कुल संग्रह",
    watchmanShareLabel: "वॉचमैन हिस्सा (50%)",
    watchmanSyncHint: "हर +1 पास तुरंत लाइव मैप पर पार्किंग की स्थिति अपडेट करता है।",
    roleShopkeeper: "दुकानदार",
    roleWatchman: "वॉचमैन",
    roleVerifier: "सत्यापनकर्ता",
    roleAdmin: "एडमिन",
    roleNmc: "NMC अधिकारी",
    layersBtn: "लेयर्स",
    destinationLabel: "गंतव्य",
    searchAreaLabel: "खोज क्षेत्र",
    yourGpsLabel: "आपका GPS",
    gpsRemoteTag: "~{km} km दूर",
    gpsInCityTag: "नागपुर में",
    walkRingUnit: "दायरा",
    radiusQuickShort: "250m तेज़",
    radiusStdShort: "650m सामान्य",
    radiusPeakShort: "1km पीक",
    anchorGroupHubs: "नागपुर पायलट ज़ोन",
    anchorGroupLandmarks: "प्रमुख मेट्रो और बाज़ार स्थान",
    eveningLitTag: "शाम की रोशनी ठीक",
    eveningCheckTag: "रात्रि जांच बाकी",
    tapStatusHint: "पास के ड्राइवरों को मार्गदर्शन देने के लिए स्थिति चुनें",
    switchAccountBtn: "बदलें",
    passesIssuedShort: "जारी पास",
    collectedShort: "कुल संग्रह",
    share50Short: "आपका 50% हिस्सा",
    fit2wOnly: "केवल 2W",
    fitCompact4w: "कॉम्पैक्ट 4W",
    fitAll4wSuv: "सभी 4W / SUV",
    clearanceFits: "फ़िट",
    clearanceCheck: "जाँचें",
    clearanceNo: "केवल 2W",
    vehicleScooterShort: "2W स्कूटर",
    vehicleCompactShort: "कॉम्पैक्ट 4W",
    vehicleSuvShort: "बड़ी SUV",
  },
};

export function translateLegalStatus(status: string, t: TranslationSet): string {
  switch (status) {
    case "Verified_Public_Kerb":
      return t.verifiedPublicKerb;
    case "Owner_Authorized":
      return t.ownerAuthorizedLegal;
    case "Source_Supported_Legal":
    default:
      return t.sourceSupportedLegal;
  }
}

export function cleanNearbyLandmarks(raw?: string, maxItems = 2): string {
  if (!raw) return "";
  const parts = raw
    .split(";")
    .map((item) => {
      let cleaned = item.replace(/\([^)]*\)/g, "").trim();
      if (/^amenity\s+/i.test(cleaned)) {
        const tag = cleaned.replace(/^amenity\s+/i, "").trim();
        cleaned = tag.toLowerCase() === "atm" ? "ATM" : tag.charAt(0).toUpperCase() + tag.slice(1);
      } else if (/^shop\s+/i.test(cleaned)) {
        const tag = cleaned.replace(/^shop\s+/i, "").trim();
        cleaned = `${tag.charAt(0).toUpperCase() + tag.slice(1)} Shop`;
      }
      return cleaned;
    })
    .filter((item) => item && !/^unnamed\b/i.test(item));
  if (!parts.length) return "";
  const unique = Array.from(new Set(parts));
  return unique.slice(0, maxItems).join(", ");
}
