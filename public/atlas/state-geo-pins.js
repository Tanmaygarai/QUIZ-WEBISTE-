/* ============================================================================
   LEARN WITH TG — INDIA ATLAS GEO PINS DATASET (36 STATES & UNION TERRITORIES)
   Curated District Hubs, River Courses (polylines), & National Parks / Sanctuaries
   Full trilingual support: English (en), Bengali (bn), Hindi (hi)
   ============================================================================ */
window.STATE_GEO_PINS = {
  "West Bengal": {
    districts: [
      { id: "wb-kol", coords: [88.36, 22.57], isCapital: true, name: { en: "Kolkata", bn: "কলকাতা", hi: "कोलकाता" }, info: { en: "State Capital · Cultural & financial hub on Hooghly River", bn: "রাজধানী · হুগলি নদীর তীরে ঐতিহাসিক ও সাংস্কৃতিক কেন্দ্র", hi: "राजधानी · हुगली नदी के तट पर सांस्कृतिक व आर्थिक केंद्र" } },
      { id: "wb-dar", coords: [88.26, 27.04], name: { en: "Darjeeling", bn: "দার্জিলিং", hi: "दार्जिलिंग" }, info: { en: "Queen of Hills · GI-tagged Tea & UNESCO Himalayan Railway", bn: "পাহাড়ের রানি · জিআই চা ও ইউনেস্কো টয় ট্রেন", hi: "पहाड़ों की रानी · जीआई चाय व यूनेस्को टॉय ट्रेन" } },
      { id: "wb-sil", coords: [88.43, 26.72], name: { en: "Siliguri (Jalpaiguri)", bn: "শিলিগুড়ি (জলপাইগুড়ি)", hi: "सिलीगुड़ी (जलपाईगुड़ी)" }, info: { en: "Gateway to North-East India · Chicken's Neck corridor", bn: "উত্তর-পূর্ব ভারতের প্রবেশদ্বার · শিলিগুড়ি করিডোর", hi: "पूर्वोत्तर भारत का प्रवेश द्वार · सिलीगुड़ी कॉरिडोर" } },
      { id: "wb-mur", coords: [88.27, 24.18], name: { en: "Murshidabad", bn: "মুর্শিদাবাদ", hi: "मुर्शिदाबाद" }, info: { en: "Historic Nawabi capital · Hazarduari Palace & Silk", bn: "ঐতিহাসিক নবাবী রাজধানী · হাজারদুয়ারী ও রেশম শিল্প", hi: "ऐतिहासिक नवाबी राजधानी · हजारद्वारी महल व रेशम" } },
      { id: "wb-dur", coords: [87.31, 23.52], name: { en: "Durgapur (Paschim Bardhaman)", bn: "দুর্গাপুর (পশ্চিম বর্ধমান)", hi: "दुर्गापुर (पश्चिम बर्दवान)" }, info: { en: "Ruhr of India · Major steel & coal industrial belt", bn: "ভারতের রূঢ় · ইস্পাত ও কয়লা শিল্পাঞ্চল", hi: "भारत का रूर · प्रमुख इस्पात व कोयला औद्योगिक क्षेत्र" } },
      { id: "wb-pur", coords: [86.36, 23.33], name: { en: "Purulia", bn: "পুরুলিয়া", hi: "पुरुलिया" }, info: { en: "Chota Nagpur Plateau edge · Chhau Dance & Ayodhya Hills", bn: "ছোটনাগপুর মালভূমি · ছৌ নাচ ও অযোধ্যা পাহাড়", hi: "छोटानागपुर पठार · छऊ नृत्य व अयोध्या पहाड़ियाँ" } }
    ],
    rivers: [
      { id: "wb-riv-ganga", name: { en: "Ganga – Bhagirathi – Hooghly", bn: "গঙ্গা – ভাগীরথী – হুগলি", hi: "गंगा – भागीरथी – हुगली" }, info: { en: "Lifeline of Bengal; enters via Farakka Barrage and flows past Kolkata to Bay of Bengal", bn: "বাংলার প্রধান নদী; ফারাক্কা দিয়ে প্রবেশ করে কলকাতা হয়ে বঙ্গোপসাগরে মেশে", hi: "बंगाल की जीवनरेखा; फरक्का बैराज से प्रवेश कर कोलकाता होते हुए बंगाल की खाड़ी में मिलती है" }, path: [[87.89, 24.81], [88.27, 24.18], [88.36, 23.41], [88.36, 22.57], [88.12, 21.85]] },
      { id: "wb-riv-teesta", name: { en: "Teesta River", bn: "তিস্তা নদী", hi: "तीस्ता नदी" }, info: { en: "Fast-flowing Himalayan river through Kalimpong, Jalpaiguri & Cooch Behar", bn: "উত্তরবঙ্গের খরস্রোতা হিমালয় নদী; জলপাইগুড়ি ও কোচবিহার দিয়ে প্রবাহিত", hi: "उत्तर बंगाल की प्रमुख हिमालयी नदी; जलपाईगुड़ी व कूचबिहार से बहती है" }, path: [[88.53, 27.08], [88.45, 26.86], [88.72, 26.53], [89.08, 26.25]] },
      { id: "wb-riv-damodar", name: { en: "Damodar River", bn: "দামোদর নদী", hi: "दामोदर नदी" }, info: { en: "DVC multipurpose dams; flows across Purulia, Bankura, Bardhaman & Howrah", bn: "দামোদর ভ্যালি প্রকল্প (DVC); পশ্চিম বর্ধমান ও বাঁকুড়া দিয়ে প্রবাহিত", hi: "दामोदर घाटी परियोजना (DVC); बर्दवान और बांकुड़ा से बहती है" }, path: [[86.78, 23.68], [87.31, 23.50], [87.86, 23.22], [88.10, 22.48]] }
    ],
    parks: [
      { id: "wb-np-sundarban", coords: [88.85, 21.95], name: { en: "Sundarbans National Park", bn: "সুন্দরবন জাতীয় উদ্যান", hi: "सुंदरबन राष्ट्रीय उद्यान" }, info: { en: "UNESCO Heritage & Biosphere Reserve · Largest mangrove forest & Royal Bengal Tiger", bn: "ইউনেস্কো বিশ্ব ঐতিহ্য · বৃহত্তম ম্যানগ্রোভ অরণ্য ও রয়্যাল বেঙ্গল টাইগার", hi: "यूनेस्को विश्व धरोहर · सबसे बड़ा मैंग्रोव वन व रॉयल बंगाल टाइगर" } },
      { id: "wb-np-jaldapara", coords: [89.29, 26.68], name: { en: "Jaldapara National Park", bn: "জলদাপাড়া জাতীয় উদ্যান", hi: "जलदापाड़ा राष्ट्रीय उद्यान" }, info: { en: "Alipurduar foothills · Famous for Indian One-horned Rhinoceros", bn: "আলিপুরদুয়ার · একশৃঙ্গ গণ্ডারের জন্য বিখ্যাত", hi: "अलीपुरद्वार · एक सींग वाले गैंडे के लिए प्रसिद्ध" } },
      { id: "wb-np-gorumara", coords: [88.80, 26.71], name: { en: "Gorumara National Park", bn: "গরুমারা জাতীয় উদ্যান", hi: "गोरुमारा राष्ट्रीय उद्यान" }, info: { en: "Dooars Terai forest · Indian Rhinoceros & Gaur habitat", bn: "ডুয়ার্সের তরাই অরণ্য · গণ্ডার ও গৌরের আবাসস্থল", hi: "डुआर्स तराई वन · गैंडा व गौर का प्रमुख आवास" } },
      { id: "wb-np-singalila", coords: [88.06, 27.10], name: { en: "Singalila National Park", bn: "সিঙ্গালীলা জাতীয় উদ্যান", hi: "सिंगालीला राष्ट्रीय उद्यान" }, info: { en: "Highest national park in WB (Sandakphu) · Red Panda habitat", bn: "পশ্চিমবঙ্গের সর্বোচ্চ জাতীয় উদ্যান (সান্দাকফু) · রেড পাণ্ডার আবাস", hi: "पश्चिम बंगाल का सबसे ऊँचा उद्यान (संदाकफू) · रेड पांडा का आवास" } }
    ]
  },

  "Uttar Pradesh": {
    districts: [
      { id: "up-lko", coords: [80.95, 26.85], isCapital: true, name: { en: "Lucknow", bn: "লখনউ", hi: "लखनऊ" }, info: { en: "State Capital · City of Nawabs on Gomti River", bn: "রাজধানী · গোমতী নদীর তীরে নবাবদের শহর", hi: "राजधानी · गोमती नदी तट पर नवाबों का शहर" } },
      { id: "up-vns", coords: [82.99, 25.32], name: { en: "Varanasi", bn: "বারাণসী", hi: "वाराणसी" }, info: { en: "Ancient spiritual & cultural city on Ganga · Banarasi Silk", bn: "গঙ্গাতীরের প্রাচীন তীর্থ ও সাংস্কৃতিক নগরী", hi: "गंगा तट पर प्राचीन सांस्कृतिक नगरी · बनारसी रेशम" } },
      { id: "up-agr", coords: [78.01, 27.18], name: { en: "Agra", bn: "आगरा / আগ্রা", hi: "आगरा" }, info: { en: "Home to UNESCO Taj Mahal, Agra Fort & Fatehpur Sikri", bn: "তাজমহল, আগ্রা দুর্গ ও ফতেপুর সিক্রির শহর", hi: "ताजमहल, आगरा किला व फतेहपुर सीकरी के लिए प्रसिद्ध" } },
      { id: "up-prg", coords: [81.85, 25.44], name: { en: "Prayagraj", bn: "প্রয়াগরাজ", hi: "प्रयागराज" }, info: { en: "Triveni Sangam (Ganga-Yamuna confluence) · High Court seat", bn: "ত্রিবেণী সঙ্গম (গঙ্গা-যমুনা মিলনস্থল) · হাইকোর্ট", hi: "त्रिवेणी संगम (गंगा-यमुना संगम) · उच्च न्यायालय" } },
      { id: "up-knp", coords: [80.33, 26.45], name: { en: "Kanpur", bn: "কানপুর", hi: "कानपुर" }, info: { en: "Manchester of North India · IIT Kanpur & Leather hub", bn: "উত্তর ভারতের ম্যানচেস্টার · আইআইটি কানপুর", hi: "उत्तर भारत का मैनचेस्टर · IIT कानपुर व चर्म उद्योग" } },
      { id: "up-gkp", coords: [83.37, 26.76], name: { en: "Gorakhpur", bn: "গোরখপুর", hi: "गोरखपुर" }, info: { en: "Eastern UP hub on Rapti River · Terracotta GI craft", bn: "পূর্ব উত্তরপ্রদেশের কেন্দ্র · রাপ্তি নদী ও টেরাকোটা", hi: "पूर्वी यूपी का प्रमुख केंद्र · राप्ती नदी व टेराकोटा" } }
    ],
    rivers: [
      { id: "up-riv-ganga", name: { en: "Ganga River", bn: "গঙ্গা নদী", hi: "गंगा नदी" }, info: { en: "Enters UP at Bijnor, flows past Kannauj, Kanpur, Prayagraj & Varanasi", bn: "বিজনোর দিয়ে প্রবেশ করে কানপুর, প্রয়াগরাজ ও বারাণসী হয়ে প্রবাহিত", hi: "बिजनौर से प्रवेश कर कानपुर, प्रयागराज व वाराणसी से होकर बहती है" }, path: [[78.12, 29.38], [78.28, 28.10], [79.90, 27.05], [80.35, 26.47], [81.86, 25.44], [83.02, 25.32], [84.15, 25.73]] },
      { id: "up-riv-yamuna", name: { en: "Yamuna River", bn: "যমুনা নদী", hi: "यमुना नदी" }, info: { en: "Largest Ganga tributary; flows past Mathura, Agra, Etawah & joins at Prayagraj", bn: "গঙ্গার দীর্ঘতম উপনদী; মথুরা, আগ্রা হয়ে প্রয়াগরাজে মেশে", hi: "गंगा की सबसे लंबी सहायक नदी; मथुरा, आगरा होते हुए प्रयागराज में मिलती है" }, path: [[77.45, 29.85], [77.68, 27.49], [78.03, 27.18], [79.02, 26.76], [80.35, 25.92], [81.86, 25.42]] },
      { id: "up-riv-gomti", name: { en: "Gomti River", bn: "গোমতী নদী", hi: "गोमती नदी" }, info: { en: "Originates at Gomat Taal (Pilibhit); passes through Lucknow & Jaunpur", bn: "পিলিভীত থেকে উৎপন্ন হয়ে লখনউ ও জৌনপুর হয়ে গঙ্গায় মেশে", hi: "पीलीभीत से निकलकर लखनऊ व जौनपुर होते हुए गंगा में मिलती है" }, path: [[80.12, 28.42], [80.70, 27.62], [80.95, 26.86], [82.68, 25.74], [83.17, 25.51]] }
    ],
    parks: [
      { id: "up-np-dudhwa", coords: [80.66, 28.50], name: { en: "Dudhwa National Park", bn: "দুধওয়া জাতীয় উদ্যান", hi: "दुधवा राष्ट्रीय उद्यान" }, info: { en: "Lakhimpur Kheri Terai · Barasingha (Swamp Deer) & Tigers", bn: "লখিমপুর খেরি · বারশিঙ্গা হরিণ ও বাঘের অভয়ারণ্য", hi: "लखीमपुर खीरी · बारहसिंगा व बाघों के लिए प्रसिद्ध" } },
      { id: "up-np-pilibhit", coords: [80.02, 28.72], name: { en: "Pilibhit Tiger Reserve", bn: "পিলিভীত ব্যাঘ্র প্রকল্প", hi: "पीलीभीत टाइगर रिज़र्व" }, info: { en: "TX2 Global Award winner for doubling wild tiger population", bn: "বাঘের সংখ্যা দ্বিগুণ করার জন্য আন্তর্জাতিক TX2 পুরস্কারজয়ী", hi: "बाघों की संख्या दोगुनी करने हेतु TX2 पुरस्कार विजेता" } },
      { id: "up-np-chambal", coords: [78.65, 26.79], name: { en: "National Chambal Sanctuary", bn: "জাতীয় চম্বল অভয়ারণ্য", hi: "राष्ट्रीय चंबल अभयारण्य" }, info: { en: "Tri-junction river sanctuary protecting Gharial & Gangetic Dolphin", bn: "ঘড়িয়াল ও গাঙ্গেয় ডলফিন সংরক্ষণ কেন্দ্র", hi: "घड़ियाल व गंगा डॉल्फिन संरक्षण के लिए प्रसिद्ध" } }
    ]
  },

  "Maharashtra": {
    districts: [
      { id: "mh-mum", coords: [72.88, 19.08], isCapital: true, name: { en: "Mumbai", bn: "মুম্বই", hi: "मुंबई" }, info: { en: "State & Financial Capital of India · Major Arabian Sea port", bn: "রাজধানী ও ভারতের অর্থনৈতিক কেন্দ্র · আরব সাগরের বন্দর", hi: "राजधानी व भारत की आर्थिक राजधानी · प्रमुख बंदरगाह" } },
      { id: "mh-pun", coords: [73.86, 18.52], name: { en: "Pune", bn: "পুনে", hi: "पुणे" }, info: { en: "Oxford of the East · IT, Auto & Education powerhouse", bn: "প্রাচ্যের অক্সফোর্ড · শিক্ষা ও তথ্যপ্রযুক্তি কেন্দ্র", hi: "पूर्व का ऑक्सफोर्ड · शिक्षा व आईटी केंद्र" } },
      { id: "mh-nag", coords: [79.09, 21.15], name: { en: "Nagpur", bn: "নাগপুর", hi: "नागपुर" }, info: { en: "Zero Mile Centre of India · Winter Capital & Orange City", bn: "ভারতের জিরো মাইল কেন্দ্র · শীতকালীন রাজধানী ও কমলালেবুর শহর", hi: "भारत का ज़ीरो माइल केंद्र · शीतकालीन राजधानी व संतरा नगरी" } },
      { id: "mh-aur", coords: [75.34, 19.88], name: { en: "Chhatrapati Sambhajinagar", bn: "ছত্রপতি সম্ভাজীনগর", hi: "छत्रपति संभाजीनगर" }, info: { en: "Gateway to UNESCO Ajanta & Ellora Caves", bn: "ইউনেস্কো অজন্তা ও ইলোরা গুহার প্রবেশদ্বার", hi: "यूनेस्को अजंता व एलोरा गुफाओं का प्रवेश द्वार" } },
      { id: "mh-nsk", coords: [73.79, 20.00], name: { en: "Nashik", bn: "নাসিক", hi: "नासिक" }, info: { en: "Origin of Godavari (Trimbakeshwar) · Wine Capital", bn: "গোদাবরীর উৎস (ত্র্যম্বকেশ্বর) · আঙুর ও ওয়াইন নগরী", hi: "गोदावरी का उद्गम (त्र्यंबकेश्वर) · अंगूर नगरी" } }
    ],
    rivers: [
      { id: "mh-riv-godavari", name: { en: "Godavari River", bn: "গোদাবরী নদী", hi: "गोदावरी नदी" }, info: { en: "Dakshin Ganga; rises near Nashik and flows southeast across Marathwada", bn: "দক্ষিণ গঙ্গা; নাসিকের কাছে উৎপন্ন হয়ে পূর্বদিকে প্রবাহিত", hi: "दक्षिण गंगा; नासिक के पास से निकलकर मराठवाड़ा से बहती है" }, path: [[73.53, 19.93], [74.65, 19.55], [75.95, 19.35], [77.31, 19.16]] },
      { id: "mh-riv-krishna", name: { en: "Krishna River", bn: "কৃষ্ণা নদী", hi: "कृष्णा नदी" }, info: { en: "Originates at Mahabaleshwar (Satara) in Western Ghats", bn: "মহাবালেশ্বর থেকে উৎপন্ন হয়ে পশ্চিম মহারাষ্ট্রের মধ্যে দিয়ে প্রবাহিত", hi: "महाबलेश्वर से निकलकर पश्चिमी महाराष्ट्र में बहती है" }, path: [[73.66, 17.92], [74.18, 17.32], [74.56, 16.85]] },
      { id: "mh-riv-tapi", name: { en: "Tapi River", bn: "তাপ্তি নদী", hi: "ताप्ती नदी" }, info: { en: "West-flowing rift valley river through Jalgaon & Khandesh", bn: "জলগাঁও ও খানদেশ অঞ্চল দিয়ে পশ্চিমমুখী নদী", hi: "जलगाँव व खानदेश से होकर पश्चिम की ओर बहने वाली नदी" }, path: [[76.85, 21.30], [75.56, 21.08], [74.22, 21.46]] }
    ],
    parks: [
      { id: "mh-np-tadoba", coords: [79.33, 20.24], name: { en: "Tadoba-Andhari Tiger Reserve", bn: "তাডোবা-আন্ধারি ব্যাঘ্র প্রকল্প", hi: "ताडोबा-अंधारी टाइगर रिज़र्व" }, info: { en: "Chandrapur · Maharashtra's oldest & largest National Park", bn: "চন্দ্রপুর · মহারাষ্ট্রের প্রাচীনতম ও বৃহত্তম জাতীয় উদ্যান", hi: "चंद्रपुर · महाराष्ट्र का सबसे पुराना व बड़ा राष्ट्रीय उद्यान" } },
      { id: "mh-np-sg", coords: [72.92, 19.22], name: { en: "Sanjay Gandhi National Park", bn: "সঞ্জয় গান্ধী জাতীয় উদ্যান", hi: "संजय गांधी राष्ट्रीय उद्यान" }, info: { en: "Rare urban national park in Mumbai · Kanheri Buddhist Caves", bn: "মুম্বই শহরের ভেতরে উদ্যান · প্রাচীন কানহেরি গুহা", hi: "मुंबई के भीतर स्थित उद्यान · कान्हेरी बौद्ध गुफाएँ" } },
      { id: "mh-np-pench", coords: [79.22, 21.62], name: { en: "Pench National Park (MH)", bn: "পেঞ্চ জাতীয় উদ্যান", hi: "पेंच राष्ट्रीय उद्यान" }, info: { en: "Satpura foothills · Kipling's Jungle Book inspiration landscape", bn: "সাতপুরা পাদদেশ · বাঘ ও বন্যপ্রাণী সংরক্ষণ", hi: "सतपुड़ा तलहटी · बाघ संरक्षण केंद्र" } }
    ]
  },

  "Bihar": {
    districts: [
      { id: "br-pat", coords: [85.14, 25.60], isCapital: true, name: { en: "Patna", bn: "পাটনা", hi: "पटना" }, info: { en: "Capital (ancient Pataliputra) on Ganga · Golghar", bn: "রাজধানী (প্রাচীন পাটলিপুত্র) · গঙ্গা ও সোন সঙ্গমের কাছে", hi: "राजधानी (प्राचीन पाटलिपुत्र) · गंगा तट पर स्थित" } },
      { id: "br-gay", coords: [85.00, 24.79], name: { en: "Gaya (Bodh Gaya)", bn: "গয়া (বোধগয়া)", hi: "गया (बोधगया)" }, info: { en: "UNESCO Mahabodhi Temple · Enlightenment site of Lord Buddha", bn: "ইউনেস্কো মহাবোধি মন্দির · বুদ্ধদেবের জ্ঞানলাভের স্থান", hi: "यूनेस्को महाबोधि मंदिर · भगवान बुद्ध की ज्ञान स्थली" } },
      { id: "br-nal", coords: [85.44, 25.13], name: { en: "Nalanda", bn: "নালন্দা", hi: "नालंदा" }, info: { en: "UNESCO ruins of ancient Nalanda Mahavihara University", bn: "প্রাচীন নালন্দা মহাবিহার (ইউনেস্কো বিশ্ব ঐতিহ্য)", hi: "प्राचीन नालंदा महाविहार (यूनेस्को विश्व धरोहर)" } },
      { id: "br-bhg", coords: [86.98, 25.24], name: { en: "Bhagalpur", bn: "ভাগলপুর", hi: "भागलपुर" }, info: { en: "Silk City on Ganga · Vikramshila Gangetic Dolphin Sanctuary", bn: "রেশম নগরী · বিক্রমশিলা ডলফিন অভয়ারণ্য", hi: "सिल्क सिटी · विक्रमशिला डॉल्फिन अभयारण्य" } },
      { id: "br-muz", coords: [85.39, 26.12], name: { en: "Muzaffarpur", bn: "মুজাফফরপুর", hi: "मुजफ्फरपुर" }, info: { en: "North Bihar hub · Famous for GI-tagged Shahi Litchi", bn: "উত্তর বিহারের কেন্দ্র · জিআই শাহী লিচুর জন্য খ্যাত", hi: "उत्तर बिहार का केंद्र · जीआई शाही लीची के लिए प्रसिद्ध" } }
    ],
    rivers: [
      { id: "br-riv-ganga", name: { en: "Ganga River", bn: "গঙ্গা নদী", hi: "गंगा नदी" }, info: { en: "Divides Bihar into North & South plains from Buxar to Katihar", bn: "বক্সার থেকে কাটিহার পর্যন্ত বিহারকে দুই ভাগে ভাগ করে প্রবাহিত", hi: "बक्सर से कटिहार तक बिहार को दो भागों में बाँटकर बहती है" }, path: [[83.97, 25.58], [85.14, 25.63], [86.13, 25.41], [86.98, 25.27], [87.62, 25.32]] },
      { id: "br-riv-kosi", name: { en: "Kosi River", bn: "কোশী নদী", hi: "कोसी नदी" }, info: { en: "Called Sorrow of Bihar for shifting courses; joins Ganga near Kursela", bn: "গতিপথ পরিবর্তনের কারণে 'বিহারের দুঃখ' নামে পরিচিত", hi: "मार्ग बदलने के कारण 'बिहार का शोक' कहलाती है" }, path: [[86.93, 26.52], [86.60, 26.05], [87.24, 25.42]] },
      { id: "br-riv-gandak", name: { en: "Gandak River", bn: "গণ্ডক নদী", hi: "गंडक नदी" }, info: { en: "Enters at Valmikinagar and meets Ganga near Hajipur/Patna", bn: "বাল্মীকিনগর দিয়ে প্রবেশ করে হাজিপুরের কাছে গঙ্গায় মেশে", hi: "वाल्मीकिनगर से प्रवेश कर हाजीपुर के पास गंगा में मिलती है" }, path: [[83.91, 27.44], [84.42, 26.64], [85.18, 25.69]] }
    ],
    parks: [
      { id: "br-np-valmiki", coords: [83.94, 27.38], name: { en: "Valmiki National Park", bn: "বাল্মীকি জাতীয় উদ্যান", hi: "वाल्मीकि राष्ट्रीय उद्यान" }, info: { en: "West Champaran · Bihar's only National Park & Tiger Reserve", bn: "পশ্চিম চম্পারণ · বিহারের একমাত্র জাতীয় উদ্যান ও ব্যাঘ্র প্রকল্প", hi: "पश्चिम चंपारण · बिहार का एकमात्र राष्ट्रीय उद्यान व टाइगर रिज़र्व" } },
      { id: "br-np-kanwar", coords: [86.15, 25.62], name: { en: "Kanwar Lake Bird Sanctuary", bn: "কানওয়ার ঝিল পাখিরালয়", hi: "कांवर झील पक्षी अभयारण्य" }, info: { en: "Begusarai · Asia's largest freshwater oxbow lake & Ramsar site", bn: "বেগুসরাই · রামসার জলাভূমি ও এশিয়ার বৃহত্তম অশ্বখুরাকৃতি হ্রদ", hi: "बेगूसराय · रामसर आर्द्रभूमि व गोखुर झील" } }
    ]
  },

  "Rajasthan": {
    districts: [
      { id: "rj-jai", coords: [75.79, 26.91], isCapital: true, name: { en: "Jaipur", bn: "জয়পুর", hi: "जयपुर" }, info: { en: "Capital (Pink City) · UNESCO Walled City & Hawa Mahal", bn: "রাজধানী (গোলাপি শহর) · ইউনেস্কো ঐতিহ্য নগরী", hi: "राजधानी (पिंक सिटी) · यूनेस्को विरासत शहर" } },
      { id: "rj-jdh", coords: [73.02, 26.24], name: { en: "Jodhpur", bn: "যোধপুর", hi: "जोधपुर" }, info: { en: "Blue City & Sun City · Mehrangarh Fort on Thar edge", bn: "নীল শহর · মেহেরানগড় দুর্গ ও থর মরুভূমির প্রবেশদ্বার", hi: "ब्लू सिटी व सन सिटी · मेहरानगढ़ किला" } },
      { id: "rj-udp", coords: [73.71, 24.58], name: { en: "Udaipur", bn: "উদয়পুর", hi: "उदयपुर" }, info: { en: "City of Lakes (Pichola, Fateh Sagar) in Aravalli hills", bn: "হ্রদের শহর · আরাবল্লী পাহাড়ের মাঝে পিচোলা হ্রদ", hi: "झीलों की नगरी · अरावली की पहाड़ियों में पिछोला झील" } },
      { id: "rj-jsm", coords: [70.91, 26.91], name: { en: "Jaisalmer", bn: "জয়সলমের", hi: "जैसलमेर" }, info: { en: "Golden City in Thar Desert · Sonar Quila (Living Fort)", bn: "সোনালি শহর · থর মরুভূমির মাঝে সোনার কেল্লা", hi: "स्वर्ण नगरी · थार मरुस्थल में सोनार किला" } },
      { id: "rj-kot", coords: [75.86, 25.21], name: { en: "Kota", bn: "কোটা", hi: "कोटा" }, info: { en: "Education & industrial city on Chambal River", bn: "চম্বল নদীর তীরে শিক্ষা ও শিল্পনগরী", hi: "चंबल नदी तट पर शिक्षा व औद्योगिक नगरी" } }
    ],
    rivers: [
      { id: "rj-riv-luni", name: { en: "Luni River", bn: "লুনি নদী", hi: "लूनी नदी" }, info: { en: "Major seasonal inland river of Thar Desert (drains into Rann of Kutch)", bn: "থর মরুভূমির প্রধান অন্তর্বাহিনী নদী (কচ্ছের রণে মিশে যায়)", hi: "थार मरुस्थल की प्रमुख अंतःप्रवाही नदी (कच्छ के रण में विलीन)" }, path: [[74.62, 26.45], [73.32, 26.05], [72.24, 25.75], [71.35, 24.85]] },
      { id: "rj-riv-chambal", name: { en: "Chambal River", bn: "চম্বল নদী", hi: "चंबल नदी" }, info: { en: "Perennial river past Kota; famous for ravines & Gandhi Sagar/Rana Pratap Sagar", bn: "কোটা শহর দিয়ে প্রবাহিত প্রধান নদী", hi: "कोटा से होकर बहने वाली बारहमासी नदी" }, path: [[75.56, 24.82], [75.86, 25.21], [76.50, 25.85], [77.88, 26.68]] }
    ],
    parks: [
      { id: "rj-np-ranthambore", coords: [76.50, 26.02], name: { en: "Ranthambore National Park", bn: "রণথম্বোর জাতীয় উদ্যান", hi: "रणथंभौर राष्ट्रीय उद्यान" }, info: { en: "Sawai Madhopur · Iconic Bengal Tiger reserve & historic fort", bn: "সাওয়াই মাধোপুর · বিখ্যাত ব্যাঘ্র প্রকল্প ও ঐতিহাসিক দুর্গ", hi: "सवाई माधोपुर · विश्व प्रसिद्ध बाघ अभयारण्य" } },
      { id: "rj-np-keoladeo", coords: [77.52, 27.16], name: { en: "Keoladeo National Park", bn: "কেওলাদেও জাতীয় উদ্যান", hi: "केवलादेव राष्ट्रीय उद्यान" }, info: { en: "Bharatpur · UNESCO Heritage migratory bird wetland", bn: "ভরতপুর · ইউনেস্কো বিশ্ব ঐতিহ্য ও পরিযায়ী পাখির জলাভূমি", hi: "भरतपुर · यूनेस्को धरोहर प्रवासी पक्षी विहार" } },
      { id: "rj-np-desert", coords: [70.61, 26.71], name: { en: "Desert National Park", bn: "মরুভূমি জাতীয় উদ্যান", hi: "मरुभूमि राष्ट्रीय उद्यान" }, info: { en: "Jaisalmer-Barmer · Last stronghold of Great Indian Bustard", bn: "জয়সলমের · বিরল গ্রেট ইন্ডিয়ান বাস্টার্ড পাখির আবাস", hi: "जैसलमेर · ग्रेट इंडियन बस्टर्ड का प्रमुख आवास" } }
    ]
  },

  "Madhya Pradesh": {
    districts: [
      { id: "mp-bho", coords: [77.41, 23.26], isCapital: true, name: { en: "Bhopal", bn: "ভোপাল", hi: "भोपाल" }, info: { en: "State Capital · City of Lakes near Bhojtal & Sanchi Stupa", bn: "রাজধানী · হ্রদের শহর ও কাছেই সাঁচি স্তূপ", hi: "राजधानी · झीलों की नगरी व निकट ही सांची स्तूप" } },
      { id: "mp-ind", coords: [75.86, 22.72], name: { en: "Indore", bn: "ইন্দোর", hi: "इंदौर" }, info: { en: "Commercial capital · IIT & IIM Indore, Cleanest City", bn: "বাণিজ্যিক রাজধানী · আইআইটি ও আইআইএম ইন্দোর", hi: "वाणिज्यिक राजधानी · IIT व IIM इंदौर, स्वच्छतम शहर" } },
      { id: "mp-jbp", coords: [79.93, 23.18], name: { en: "Jabalpur", bn: "জবলপুর", hi: "जबलपुर" }, info: { en: "MP High Court seat · Bhedaghat Marble Rocks on Narmada", bn: "মধ্যপ্রদেশ হাইকোর্ট · নর্মদার ভেড়াঘাট মার্বেল রকস", hi: "मप्र उच्च न्यायालय · नर्मदा तट पर भेड़ाघाट संगमरमर चट्टानें" } },
      { id: "mp-gwl", coords: [78.18, 26.22], name: { en: "Gwalior", bn: "গোয়ালিয়র", hi: "ग्वालियर" }, info: { en: "UNESCO Creative City of Music · Historic Gwalior Fort", bn: "ইউনেস্কো সংগীত নগরী · ঐতিহাসিক গোয়ালিয়র দুর্গ", hi: "यूनेस्को संगीत नगरी · ऐतिहासिक ग्वालियर किला" } },
      { id: "mp-ujn", coords: [75.78, 23.18], name: { en: "Ujjain", bn: "উজ্জয়িনী", hi: "उज्जैन" }, info: { en: "Ancient Avanti on Shipra River · Mahakaleshwar & Tropic of Cancer", bn: "শিপ্রা তীরে প্রাচীন অবন্তী · মহাকালেশ্বর জ্যোতির্লিঙ্গ", hi: "क्षिप्रा तट पर प्राचीन अवंतिका · महाकालेश्वर ज्योतिर्लिंग" } }
    ],
    rivers: [
      { id: "mp-riv-narmada", name: { en: "Narmada River", bn: "নর্মদা নদী", hi: "नर्मदा नदी" }, info: { en: "Originates at Amarkantak; flows west between Vindhya & Satpura", bn: "অমরকণ্টক থেকে উৎপন্ন হয়ে বিন্ধ্য ও সাতপুরার মাঝে পশ্চিমবাহিনী নদী", hi: "अमरकंटक से निकलकर विंध्य और सतपुड़ा के बीच पश्चिम की ओर बहती है" }, path: [[81.75, 22.67], [79.93, 23.13], [77.72, 22.76], [76.15, 22.24], [74.90, 22.10]] },
      { id: "mp-riv-son", name: { en: "Son River", bn: "সোন নদী", hi: "सोन नदी" }, info: { en: "Originates near Amarkantak, flows northeast past Bansagar Dam", bn: "অমরকণ্টকের কাছে উৎপন্ন হয়ে উত্তর-পূর্ব দিকে প্রবাহিত", hi: "अमरकंटक के पास से निकलकर बाणसागर बांध होते हुए उत्तर-पूर्व में बहती है" }, path: [[81.70, 22.80], [81.28, 24.19], [82.65, 24.55]] }
    ],
    parks: [
      { id: "mp-np-kanha", coords: [80.61, 22.33], name: { en: "Kanha Tiger Reserve", bn: "কানহা ব্যাঘ্র প্রকল্প", hi: "कान्हा टाइगर रिज़र्व" }, info: { en: "Mandla-Balaghat · Saved Hard-ground Barasingha from extinction", bn: "মান্ডলা · বারশিঙ্গা হরিণ সংরক্ষণের জন্য বিশ্বখ্যাত", hi: "मंडला · हार्ड-ग्राउंड बारहसिंगा संरक्षण के लिए प्रसिद्ध" } },
      { id: "mp-np-bandhavgarh", coords: [81.02, 23.72], name: { en: "Bandhavgarh National Park", bn: "বান্ধবগড় জাতীয় উদ্যান", hi: "बांधवगढ़ राष्ट्रीय उद्यान" }, info: { en: "Umaria · Highest density of Royal Bengal Tigers in India", bn: "উমারিয়া · ভারতে বাঘের অন্যতম সর্বোচ্চ ঘনত্ব", hi: "उमरिया · भारत में बाघों के उच्चतम घनत्व हेतु प्रसिद्ध" } },
      { id: "mp-np-kuno", coords: [77.12, 25.63], name: { en: "Kuno National Park", bn: "কুনো জাতীয় উদ্যান", hi: "कूनो राष्ट्रीय उद्यान" }, info: { en: "Sheopur · Historic site of India's Project Cheetah reintroduction", bn: "শিওপুর · ভারতে চিতা পুনরায় ফিরিয়ে আনার ঐতিহাসিক কেন্দ্র", hi: "श्योपुर · भारत में चीता पुनर्वास परियोजना का केंद्र" } }
    ]
  },

  "Gujarat": {
    districts: [
      { id: "gj-gnr", coords: [72.64, 23.22], isCapital: true, name: { en: "Gandhinagar", bn: "গান্ধীনগর", hi: "गांधीनगर" }, info: { en: "State Capital · Green planned city & GIFT City hub", bn: "রাজধানী · পরিকল্পিত সবুজ শহর ও গিফট সিটি", hi: "राजधानी · सुनियोजित हरित शहर व गिफ्ट सिटी" } },
      { id: "gj-amd", coords: [72.57, 23.02], name: { en: "Ahmedabad", bn: "আহমেদাবাদ", hi: "अहमदाबाद" }, info: { en: "India's 1st UNESCO World Heritage City · Sabarmati Ashram", bn: "ভারতের প্রথম ইউনেস্কো ঐতিহ্য শহর · সবরমতী আশ্রম", hi: "भारत का पहला यूनेस्को विरासत शहर · साबरमती आश्रम" } },
      { id: "gj-srt", coords: [72.83, 21.17], name: { en: "Surat", bn: "সুরাট", hi: "सूरत" }, info: { en: "Diamond & Textile City on Tapi River", bn: "তাপ্তি তীরে হীরা ও বস্ত্রশিল্পের রাজধানী", hi: "ताप्ती नदी तट पर हीरा व वस्त्र नगरी" } },
      { id: "gj-vad", coords: [73.18, 22.31], name: { en: "Vadodara", bn: "বদোদরা", hi: "वडोदरा" }, info: { en: "Cultural Capital · Laxmi Vilas Palace & Statue of Unity gateway", bn: "সাংস্কৃতিক কেন্দ্র · স্ট্যাচু অব ইউনিটির প্রবেশদ্বার", hi: "सांस्कृतिक नगरी · स्टैच्यू ऑफ यूनिटी का प्रवेश द्वार" } },
      { id: "gj-bhj", coords: [69.67, 23.24], name: { en: "Bhuj (Kutch)", bn: "ভুজ (কচ্ছ)", hi: "भुज (कच्छ)" }, info: { en: "Gateway to White Rann & UNESCO Dholavira Harappan site", bn: "সাদা রণ ও হরপ্পীয় কেন্দ্র ধোলাভিরার জেলা", hi: "सफेद रण व हड़प्पा स्थल धोलावीरा का प्रवेश द्वार" } }
    ],
    rivers: [
      { id: "gj-riv-sabarmati", name: { en: "Sabarmati River", bn: "সবরমতী নদী", hi: "साबरमती नदी" }, info: { en: "Flows through Gandhinagar & Ahmedabad into Gulf of Khambhat", bn: "গান্ধীনগর ও আহমেদাবাদ হয়ে খাম্বাত উপসাগরে মেশে", hi: "गांधीनगर व अहमदाबाद से होकर खंभात की खाड़ी में गिरती है" }, path: [[72.92, 24.02], [72.64, 23.22], [72.57, 23.02], [72.42, 22.35]] },
      { id: "gj-riv-narmada", name: { en: "Narmada River", bn: "নর্মদা নদী", hi: "नर्मदा नदी" }, info: { en: "Sardar Sarovar Dam & Bharuch; drains into Arabian Sea", bn: "সর্দার সরোবর বাঁধ হয়ে ভরুচের কাছে আরব সাগরে মেশে", hi: "सरदार सरोवर बांध व भरूच होते हुए अरब सागर में मिलती है" }, path: [[73.75, 21.84], [73.02, 21.70], [72.58, 21.65]] },
      { id: "gj-riv-mahi", name: { en: "Mahi River", bn: "মাহি নদী", hi: "माही नदी" }, info: { en: "Only river in India that crosses the Tropic of Cancer twice", bn: "ভারতের একমাত্র নদী যা কর্কটক্রান্তি রেখাকে দুইবার অতিক্রম করে", hi: "भारत की एकमात्र नदी जो कर्क रेखा को दो बार काटती है" }, path: [[73.85, 23.25], [73.35, 22.65], [72.95, 22.35]] }
    ],
    parks: [
      { id: "gj-np-gir", coords: [70.80, 21.12], name: { en: "Gir National Park", bn: "গির জাতীয় উদ্যান", hi: "गिर राष्ट्रीय उद्यान" }, info: { en: "Junagadh · Only natural home of the wild Asiatic Lion", bn: "জুনাগড় · এশিয়াটিক সিংহের একমাত্র প্রাকৃতিক আবাসস্থল", hi: "जूनागढ़ · एशियाई शेरों का विश्व में एकमात्र प्राकृतिक आवास" } },
      { id: "gj-np-marine", coords: [69.92, 22.48], name: { en: "Marine National Park", bn: "সামুদ্রিক জাতীয় উদ্যান", hi: "मरीन नेशनल पार्क" }, info: { en: "Gulf of Kutch (Jamnagar) · India's 1st Marine Sanctuary", bn: "কচ্ছ উপসাগর · ভারতের প্রথম সামুদ্রিক জাতীয় উদ্যান", hi: "कच्छ की खाड़ी · भारत का पहला समुद्री राष्ट्रीय उद्यान" } },
      { id: "gj-np-velavadar", coords: [72.03, 22.05], name: { en: "Blackbuck National Park", bn: "ভেলাভাদার কৃষ্ণসার উদ্যান", hi: "वेलावदर ब्लैकबक पार्क" }, info: { en: "Bhavnagar grasslands · Large herds of Blackbuck & Wolves", bn: "ভাবনগর · কৃষ্ণসার হরিণের অন্যতম প্রধান তৃণভূমি", hi: "भावनगर · काले हिरण (कृष्णमृग) के लिए प्रसिद्ध" } }
    ]
  },

  "Karnataka": {
    districts: [
      { id: "ka-blr", coords: [77.59, 12.97], isCapital: true, name: { en: "Bengaluru", bn: "বেঙ্গালুরু", hi: "बेंगलुरु" }, info: { en: "Capital (Silicon Valley of India) · ISRO HQ & IISc", bn: "রাজধানী (ভারতের সিলিকন ভ্যালি) · ইসরো ও আইআইএসসি", hi: "राजधानी (भारत की सिलिकॉन वैली) · ISRO व IISc मुख्यालय" } },
      { id: "ka-mys", coords: [76.64, 12.30], name: { en: "Mysuru", bn: "মাইসুরু", hi: "मैसूरु" }, info: { en: "Palace City · Dussehra heritage, Silk & Sandalwood", bn: "প্রাসাদের শহর · চন্দন কাঠ, রেশম ও দশেরা ঐতিহ্য", hi: "महलों का शहर · रेशम, चंदन व दशहरा विरासत" } },
      { id: "ka-hmp", coords: [76.46, 15.33], name: { en: "Vijayanagara (Hampi)", bn: "হাম্পি (বিজয়নগর)", hi: "हम्पी (विजयनगर)" }, info: { en: "UNESCO Vijayanagara ruins on Tungabhadra River", bn: "তুঙ্গভদ্রা তীরে ইউনেস্কো বিজয়নগর ধ্বংসাবশেষ", hi: "तुंगभद्रा तट पर यूनेस्को विजयनगर साम्राज्य के अवशेष" } },
      { id: "ka-mng", coords: [74.86, 12.91], name: { en: "Mangaluru", bn: "মঙ্গালুরু", hi: "मंगलुरु" }, info: { en: "Major Konkan coast deep-water port (New Mangalore)", bn: "কঙ্কণ উপকূলের প্রধান বন্দর ও শিক্ষাকেন্দ্র", hi: "कोंकण तट का प्रमुख बंदरगाह शहर" } },
      { id: "ka-hbl", coords: [75.12, 15.36], name: { en: "Hubballi-Dharwad", bn: "হুব্বাল্লি-ধারওয়াড়", hi: "हुबली-धारवाड़" }, info: { en: "North Karnataka hub · Longest railway platform in world", bn: "উত্তর কর্ণাটকের বাণিজ্য ও রেলকেন্দ্র · আইআইটি ধারওয়াড়", hi: "उत्तरी कर्नाटक का केंद्र · विश्व का सबसे लंबा रेलवे प्लेटफॉर्म" } }
    ],
    rivers: [
      { id: "ka-riv-kaveri", name: { en: "Kaveri River", bn: "কাবেরী নদী", hi: "कावेरी नदी" }, info: { en: "Originates at Talakaveri (Kodagu); flows past KRS Dam & Shivanasamudra Falls", bn: "কোদাগুর তালাকাবেরী থেকে উৎপন্ন · শিবসমুদ্রম জলপ্রপাত", hi: "कोडागु के तालाकावेरी से उद्गम · शिवनसमुद्रम जलप्रपात" }, path: [[75.49, 12.38], [76.57, 12.42], [77.17, 12.29], [77.52, 12.08]] },
      { id: "ka-riv-tunga", name: { en: "Tungabhadra River", bn: "তুঙ্গভদ্রা নদী", hi: "तुंगभद्रा नदी" }, info: { en: "Tunga & Bhadra join near Shivamogga; flows past Hampi", bn: "শিবমোগ্গার কাছে মিলিত হয়ে হাম্পির পাশ দিয়ে প্রবাহিত", hi: "शिवमोग्गा के पास संगम कर हम्पी से होते हुए बहती है" }, path: [[75.68, 14.00], [76.33, 15.26], [77.15, 15.65]] },
      { id: "ka-riv-sharavati", name: { en: "Sharavati River", bn: "শরাবতী নদী", hi: "शरावती नदी" }, info: { en: "West-flowing river forming India's iconic Jog Falls", bn: "পশ্চিমবাহিনী নদী যেখানে অবস্থিত বিখ্যাত যোগ জলপ্রপাত", hi: "पश्चिम की ओर बहती हुई प्रसिद्ध जोग जलप्रपात बनाती है" }, path: [[75.15, 13.86], [74.81, 14.23], [74.43, 14.28]] }
    ],
    parks: [
      { id: "ka-np-bandipur", coords: [76.63, 11.66], name: { en: "Bandipur National Park", bn: "বন্দীপুর জাতীয় উদ্যান", hi: "बांदीपुर राष्ट्रीय उद्यान" }, info: { en: "Nilgiri Biosphere · Major Tiger & Asiatic Elephant reserve", bn: "নীলগিরি জীবমণ্ডল · বাঘ ও এশীয় হাতির অভয়ারণ্য", hi: "नीलगिरि बायोस्फीयर · बाघ व हाथी संरक्षण केंद्र" } },
      { id: "ka-np-nagarhole", coords: [76.12, 12.00], name: { en: "Nagarhole (Rajiv Gandhi) NP", bn: "নাগারহোল জাতীয় উদ্যান", hi: "नागरहोल राष्ट्रीय उद्यान" }, info: { en: "Kodagu-Mysuru · Famous for Black Panthers & Kabini backwaters", bn: "কোদাগু · কাবিনী জলাধার ও কালো চিতার জন্য খ্যাত", hi: "कोडागु-मैसूरु · काबिनी बैकवाटर व ब्लैक पैंथर हेतु प्रसिद्ध" } },
      { id: "ka-np-kudremukh", coords: [75.25, 13.21], name: { en: "Kudremukh National Park", bn: "কুদ্রেমুখ জাতীয় উদ্যান", hi: "कुद्रेमुख राष्ट्रीय उद्यान" }, info: { en: "Western Ghats shola forests · Lion-tailed Macaque habitat", bn: "পশ্চিমঘাট পর্বতমালা · সিংহপুচ্ছ বানরের আবাস", hi: "पश्चिमी घाट शोला वन · लायन-टेल्ड मकाक का आवास" } }
    ]
  },

  "Tamil Nadu": {
    districts: [
      { id: "tn-che", coords: [80.27, 13.08], isCapital: true, name: { en: "Chennai", bn: "চেন্নাই", hi: "चेन्नई" }, info: { en: "Capital (Detroit of Asia) · Marina Beach & IIT Madras", bn: "রাজধানী (এশিয়ার ডেট্রয়েট) · মেরিনা বিচ ও আইআইটি মাদ্রাজ", hi: "राजधानी · मरीना बीच, ऑटो हब व IIT मद्रास" } },
      { id: "tn-mdu", coords: [78.12, 9.93], name: { en: "Madurai", bn: "মাদুরাই", hi: "मदुरै" }, info: { en: "Temple City on Vaigai River · Meenakshi Amman Temple", bn: "বৈগাই তীরে মন্দির নগরী · মীনাক্ষী আম্মান মন্দির", hi: "वैगई तट पर मंदिर नगरी · मीनाक्षी अम्मन मंदिर" } },
      { id: "tn-cbe", coords: [76.96, 11.02], name: { en: "Coimbatore", bn: "কোয়েম্বাটুর", hi: "कोयंबटूर" }, info: { en: "Manchester of South India · Textile & Engineering hub", bn: "দক্ষিণ ভারতের ম্যানচেস্টার · বস্ত্র ও যন্ত্রশিল্প", hi: "दक्षिण भारत का मैनचेस्टर · वस्त्र व इंजीनियरिंग केंद्र" } },
      { id: "tn-tnj", coords: [79.14, 10.79], name: { en: "Thanjavur", bn: "তাঞ্জাভুর", hi: "तंजावुर" }, info: { en: "Granary of South India · UNESCO Brihadisvara Chola Temple", bn: "চোল স্থাপত্য · ইউনেস্কো বৃহদীশ্বর মন্দির", hi: "चोल स्थापत्य · यूनेस्को बृहदीश्वर मंदिर" } },
      { id: "tn-kny", coords: [77.54, 8.09], name: { en: "Kanniyakumari", bn: "কন্যাকুমারী", hi: "कन्याकुमारी" }, info: { en: "Southernmost tip of mainland India · Confluence of 3 seas", bn: "ভারতের মূল ভূখণ্ডের দক্ষিণতম বিন্দু · তিন সাগরের সঙ্গম", hi: "मुख्य भूमि भारत का दक्षिणतम छोर · तीन सागरों का संगम" } }
    ],
    rivers: [
      { id: "tn-riv-kaveri", name: { en: "Kaveri Delta River", bn: "কাবেরী নদী", hi: "कावेरी नदी" }, info: { en: "Enters TN via Hogenakkal & Mettur Dam; fertile delta into Bay of Bengal", bn: "মেত্তুর বাঁধ ও তাঞ্জাভুর বদ্বীপ হয়ে বঙ্গোপসাগরে মেশে", hi: "मेट्टूर बांध व तंजावुर डेल्टा होते हुए बंगाल की खाड़ी में मिलती है" }, path: [[77.78, 12.11], [77.84, 11.79], [78.69, 10.83], [79.84, 11.14]] },
      { id: "tn-riv-vaigai", name: { en: "Vaigai River", bn: "বৈগাই নদী", hi: "वैगई नदी" }, info: { en: "Originates in Varusanadu Hills; flows through Madurai toward Palk Bay", bn: "মাদুরাই শহর অতিক্রম করে পক প্রণালীর দিকে প্রবাহিত", hi: "मदुरै से होकर पाक खाड़ी की ओर बहती है" }, path: [[77.42, 9.95], [78.12, 9.93], [78.92, 9.35]] }
    ],
    parks: [
      { id: "tn-np-mudumalai", coords: [76.53, 11.58], name: { en: "Mudumalai National Park", bn: "মুদুমালাই জাতীয় উদ্যান", hi: "मुदुमलाई राष्ट्रीय उद्यान" }, info: { en: "Nilgiris tri-junction · Tigers, Elephants & Gaur", bn: "নীলগিরি · বাঘ, হাতি ও ভারতীয় বাইসন", hi: "नीलगिरि · बाघ व एशियाई हाथी अभयारण्य" } },
      { id: "tn-np-gulfmannar", coords: [79.13, 9.28], name: { en: "Gulf of Mannar Marine NP", bn: "মান্নার উপসাগর সামুদ্রিক উদ্যান", hi: "मन्नार की खाड़ी मरीन पार्क" }, info: { en: "21 coral islands · Dugong (Sea Cow) biosphere reserve", bn: "২১টি প্রবাল দ্বীপ · ডুগং (সমুদ্র-গাভী) সংরক্ষণ কেন্দ্র", hi: "21 प्रवाल द्वीप · डुगोंग (समुद्री गाय) जैव मंडल" } },
      { id: "tn-np-anamali", coords: [76.96, 10.42], name: { en: "Anamalai (Indira Gandhi) TR", bn: "আন্নামালাই ব্যাঘ্র প্রকল্প", hi: "अनामलाई टाइगर रिज़र्व" }, info: { en: "Western Ghats biodiversity · Nilgiri Tahr & Hornbills", bn: "পশ্চিমঘাট · নীলগিরি তাহর ও হর্নবিল পাখি", hi: "पश्चिमी घाट · नीलगिरि तहर का आवास" } }
    ]
  },

  "Kerala": {
    districts: [
      { id: "kl-tvm", coords: [76.94, 8.52], isCapital: true, name: { en: "Thiruvananthapuram", bn: "তিরুবনন্তপুরম", hi: "तिरुवनंतपुरम" }, info: { en: "State Capital · Vikram Sarabhai Space Centre (VSSC)", bn: "রাজধানী · বিক্রম সারাভাই স্পেস সেন্টার", hi: "राजधानी · विक्रम साराभाई अंतरिक्ष केंद्र (VSSC)" } },
      { id: "kl-koc", coords: [76.27, 9.93], name: { en: "Kochi (Ernakulam)", bn: "কোচি (এর্নাকুলাম)", hi: "कोच्चि (एर्नाकुलम)" }, info: { en: "Queen of Arabian Sea · Major port, Shipyard & Backwaters", bn: "আরব সাগরের রানি · প্রধান বন্দর ও শিপইয়ার্ড", hi: "अरब सागर की रानी · प्रमुख बंदरगाह व कोच्चि मेट्रो" } },
      { id: "kl-kzh", coords: [75.78, 11.26], name: { en: "Kozhikode (Calicut)", bn: "কোঝিকোড়", hi: "कोझीकोड" }, info: { en: "UNESCO City of Literature · Historic Malabar spice coast", bn: "ইউনেস্কো সাহিত্য নগরী · ঐতিহাসিক মালাবার উপকূল", hi: "यूनेस्को साहित्य नगरी · ऐतिहासिक मालाबार मसाला तट" } },
      { id: "kl-idk", coords: [76.97, 9.85], name: { en: "Idukki (Munnar)", bn: "ইদুক্কি (মুন্নার)", hi: "इडुक्की (मुन्नार)" }, info: { en: "Arch Dam & Western Ghats tea/spice plantations", bn: "ইদুক্কি আর্চ বাঁধ ও মুন্নারের চা-মসলার পাহাড়", hi: "इडुक्की आर्च बांध व मुन्नार चाय-मसाला क्षेत्र" } }
    ],
    rivers: [
      { id: "kl-riv-periyar", name: { en: "Periyar River", bn: "পেরিয়ার নদী", hi: "पेरियार नदी" }, info: { en: "Longest river of Kerala (Lifeline); Idukki Dam feeds Kochi coast", bn: "কেরালার দীর্ঘতম নদী · ইদুক্কি বাঁধ ও কোচি উপকূল", hi: "केरल की सबसे लंबी नदी · इडुक्की बांध व कोच्चि तट" }, path: [[77.12, 9.52], [76.95, 9.85], [76.62, 10.08], [76.20, 10.18]] },
      { id: "kl-riv-bharathapuzha", name: { en: "Bharathapuzha (Nila)", bn: "ভারতপুঝা নদী", hi: "भरतपुझा नदी" }, info: { en: "Second longest river of Kerala; cultural heartland across Palakkad", bn: "পালক্কড় গ্যাপ হয়ে প্রবাহিত কেরালার দ্বিতীয় দীর্ঘতম নদী", hi: "पालक्काड़ से होकर बहने वाली केरल की दूसरी सबसे लंबी नदी" }, path: [[76.78, 10.75], [76.30, 10.79], [75.92, 10.78]] }
    ],
    parks: [
      { id: "kl-np-periyar", coords: [77.21, 9.46], name: { en: "Periyar National Park", bn: "পেরিয়ার জাতীয় উদ্যান", hi: "पेरियार राष्ट्रीय उद्यान" }, info: { en: "Thekkady · Scenic Periyar Lake & Wild Elephants/Tigers", bn: "থেক্কাডি · পেরিয়ার হ্রদ, হাতি ও বাঘের অভয়ারণ্য", hi: "थेक्कडी · पेरियार झील व हाथी-बाघ संरक्षण" } },
      { id: "kl-np-silent", coords: [76.44, 11.13], name: { en: "Silent Valley National Park", bn: "সাইলেন্ট ভ্যালি জাতীয় উদ্যান", hi: "साइलेंट वैली राष्ट्रीय उद्यान" }, info: { en: "Nilgiris · Pristine tropical rainforest & Lion-tailed Macaque", bn: "নীলগিরি · অক্ষত চিরসবুজ অরণ্য ও সিংহপুচ্ছ বানর", hi: "नीलगिरि · अक्षुण्ण वर्षावन व लायन-टेल्ड मकाक" } },
      { id: "kl-np-eravikulam", coords: [77.05, 10.19], name: { en: "Eravikulam National Park", bn: "এরাভিকুলাম জাতীয় উদ্যান", hi: "एराविकुलम राष्ट्रीय उद्यान" }, info: { en: "Munnar (Anamudi Peak) · Home of Nilgiri Tahr & Neelakurinji", bn: "আনাইমুদি শৃঙ্গ · নীলগিরি তাহর ও নীলকুরিঞ্জি ফুল", hi: "अनामुडी शिखर · नीलगिरि तहर व नीलकुरिंजी फूल" } }
    ]
  },

  "Andhra Pradesh": {
    districts: [
      { id: "ap-amr", coords: [80.52, 16.51], isCapital: true, name: { en: "Amaravati", bn: "অমরাবতী", hi: "अमरावती" }, info: { en: "State Capital on Krishna River · Ancient Buddhist heritage", bn: "রাজধানী · কৃষ্ণা নদীর তীরে প্রাচীন বৌদ্ধ ঐতিহ্য", hi: "राजधानी · कृष्णा नदी तट पर प्राचीन बौद्ध विरासत" } },
      { id: "ap-vzg", coords: [83.30, 17.69], name: { en: "Visakhapatnam", bn: "বিশাখাপত্তনম", hi: "विशाखापत्तनम" }, info: { en: "City of Destiny · Eastern Naval Command & deep natural port", bn: "পূর্ব উপকূলের গভীর বন্দর ও ইস্টার্ন নেভাল কমান্ড", hi: "पूर्वी नौसेना कमान मुख्यालय व गहरा प्राकृतिक बंदरगाह" } },
      { id: "ap-tpt", coords: [79.42, 13.63], name: { en: "Tirupati", bn: "তিরুপতি", hi: "तिरुपति" }, info: { en: "Sacred Tirumala hills · Sri Venkateswara Temple & IIT Tirupati", bn: "তিরুমালা পাহাড় · শ্রী ভেঙ্কটেশ্বর মন্দির ও আইআইটি", hi: "तिरुमला पहाड़ियाँ · श्री वेंकटेश्वर मंदिर व IIT" } },
      { id: "ap-vja", coords: [80.65, 16.51], name: { en: "Vijayawada", bn: "বিজয়ওয়াড়া", hi: "विजयवाड़ा" }, info: { en: "Prakasam Barrage on Krishna · Kanaka Durga Temple", bn: "কৃষ্ণা নদীর প্রকাশম ব্যারেজ ও প্রধান রেল জংশন", hi: "कृष्णा नदी पर प्रकाशम बैराज व प्रमुख जंक्शन" } }
    ],
    rivers: [
      { id: "ap-riv-godavari", name: { en: "Godavari River", bn: "গোদাবরী নদী", hi: "गोदावरी नदी" }, info: { en: "Enters via Papikondalu gorge; Rajahmundry delta & Polavaram", bn: "পাপিকোণ্ডালু গিরিখাত ও রাজামুন্দ্রি বদ্বীপ হয়ে বঙ্গোপসাগরে মেশে", hi: "पापिकोंडालू दर्रे व राजमुंदरी डेल्टा से होकर बंगाल की खाड़ी में गिरती है" }, path: [[81.45, 17.55], [81.78, 17.01], [82.22, 16.65]] },
      { id: "ap-riv-krishna", name: { en: "Krishna River", bn: "কৃষ্ণা নদী", hi: "कृष्णा नदी" }, info: { en: "Flows past Srisailam, Nagarjuna Sagar, Amaravati & Vijayawada", bn: "শ্রীশৈলম, নাগার্জুন সাগর ও অমরাবতী হয়ে সাগরে মেশে", hi: "श्रीशैलम, नागार्जुन सागर व अमरावती होते हुए बंगाल की खाड़ी में मिलती है" }, path: [[78.87, 16.09], [79.31, 16.57], [80.64, 16.50], [80.92, 15.88]] }
    ],
    parks: [
      { id: "ap-np-sv", coords: [79.28, 13.70], name: { en: "Sri Venkateswara National Park", bn: "শ্রী ভেঙ্কটেশ্বর জাতীয় উদ্যান", hi: "श्री वेंकटेश्वर राष्ट्रीय उद्यान" }, info: { en: "Seshachalam Hills (Tirupati) · Red Sanders & Slender Loris", bn: "শেষাচলম পাহাড় · লাল চন্দন ও স্লেন্ডার লরিস", hi: "शेषाचलम पहाड़ियाँ · लाल चंदन का दुर्लभ वन" } },
      { id: "ap-np-papikonda", coords: [81.53, 17.46], name: { en: "Papikonda National Park", bn: "পাপিকোণ্ডা জাতীয় উদ্যান", hi: "पापिकोंडा राष्ट्रीय उद्यान" }, info: { en: "Eastern Ghats gorge on Godavari River", bn: "গোদাবরী নদীর তীরে পূর্বঘাট পর্বতমালার অভয়ারণ্য", hi: "गोदावरी नदी तट पर पूर्वी घाट का वन्यजीव क्षेत्र" } },
      { id: "ap-np-pulicat", coords: [80.18, 13.68], name: { en: "Pulicat Lake Bird Sanctuary", bn: "পুলিকট হ্রদ পাখিরালয়", hi: "पुलिकट झील पक्षी अभयारण्य" }, info: { en: "2nd largest brackish lagoon in India (near Sriharikota ISRO)", bn: "ভারতের দ্বিতীয় বৃহত্তম লবণাক্ত উপহ্রদ · ফ্ল্যামিঙ্গো পাখি", hi: "भारत की दूसरी सबसे बड़ी खारे पानी की झील · श्रीहरिकोटा के निकट" } }
    ]
  },

  "Telangana": {
    districts: [
      { id: "tg-hyd", coords: [78.49, 17.39], isCapital: true, name: { en: "Hyderabad", bn: "হায়দ্রাবাদ", hi: "हैदराबाद" }, info: { en: "Capital (City of Pearls & Cyberabad) · Charminar & Musi River", bn: "রাজধানী (মুক্তার শহর) · চারমিনার ও হাইটেক সিটি", hi: "राजधानी (मोतियों का शहर) · चारमीनार व आईटी हब" } },
      { id: "tg-wgl", coords: [79.59, 17.97], name: { en: "Warangal", bn: "ওয়ারঙ্গল", hi: "वारंगल" }, info: { en: "Kakatiya heritage · UNESCO Ramappa Temple & Thousand Pillar Temple", bn: "কাকতীয় ঐতিহ্য · ইউনেস্কো রামাপ্পা মন্দির", hi: "काकतीय विरासत · यूनेस्को रामप्पा मंदिर" } },
      { id: "tg-nzb", coords: [78.10, 18.67], name: { en: "Nizamabad", bn: "নিজামাবাদ", hi: "निज़ामाबाद" }, info: { en: "North Telangana · Turmeric hub & Nizam Sagar Dam", bn: "হলুদ চাষ ও নিজাম সাগর বাঁধের জন্য পরিচিত", hi: "हल्दी उत्पादन व निज़ाम सागर बांध क्षेत्र" } }
    ],
    rivers: [
      { id: "tg-riv-godavari", name: { en: "Godavari River", bn: "গোদাবরী নদী", hi: "गोदावरी नदी" }, info: { en: "Enters at Basar; feeds Sriram Sagar & Kaleshwaram Lift Irrigation", bn: "শ্রীরাম সাগর ও কালেশ্বরম প্রকল্পের মধ্য দিয়ে প্রবাহিত", hi: "श्रीराम सागर व कालेश्वरम परियोजना से होकर बहती है" }, path: [[77.95, 18.88], [78.65, 18.92], [79.45, 18.78], [80.22, 18.42]] },
      { id: "tg-riv-krishna", name: { en: "Krishna River", bn: "কৃষ্ণা নদী", hi: "कृष्णा नदी" }, info: { en: "Forms southern border with AP past Nagarjuna Sagar Dam", bn: "তেলেঙ্গানা-অন্ধ্র সীমান্ত ও নাগার্জুন সাগর বাঁধ", hi: "तेलंगाना-आंध्र सीमा पर नागार्जुन सागर बांध बनाती है" }, path: [[77.52, 16.38], [78.52, 16.05], [79.31, 16.57]] }
    ],
    parks: [
      { id: "tg-np-kawal", coords: [78.88, 19.12], name: { en: "Kawal Tiger Reserve", bn: "কাওয়াল ব্যাঘ্র প্রকল্প", hi: "कवल टाइगर रिज़र्व" }, info: { en: "Mancherial/Adilabad · Teak forests near Godavari basin", bn: "গোদাবরী অববাহিকার সেগুন অরণ্য ও ব্যাঘ্র প্রকল্প", hi: "गोदावरी बेसिन के सागौन वनों में स्थित बाघ रिज़र्व" } },
      { id: "tg-np-amrabad", coords: [78.80, 16.25], name: { en: "Amrabad Tiger Reserve", bn: "অমরাবাদ ব্যাঘ্র প্রকল্প", hi: "अमराबाद टाइगर रिज़र्व" }, info: { en: "Nallamala Hills · One of India's largest tiger reserves", bn: "নল্লামালা পাহাড় · অন্যতম বৃহৎ ব্যাঘ্র প্রকল্প", hi: "नल्लामला पहाड़ियाँ · भारत के सबसे बड़े टाइगर रिज़र्व में से एक" } }
    ]
  },

  "Odisha": {
    districts: [
      { id: "od-bbs", coords: [85.82, 20.30], isCapital: true, name: { en: "Bhubaneswar", bn: "ভুবনেশ্বর", hi: "भुवनेश्वर" }, info: { en: "State Capital (Temple City of India) · Lingaraja Temple", bn: "রাজধানী (মন্দিরের শহর) · লিঙ্গরাজ মন্দির", hi: "राजधानी (मंदिरों का शहर) · लिंगराज मंदिर" } },
      { id: "od-pur", coords: [85.83, 19.81], name: { en: "Puri", bn: "পুরী", hi: "पुरी" }, info: { en: "Sri Jagannath Dham · Golden Beach & nearby Konark Sun Temple", bn: "শ্রী জগন্নাথ ধাম ও কাছেই কোনার্ক সূর্যমন্দির", hi: "श्री जगन्नाथ धाम व निकट ही कोणार्क सूर्य मंदिर" } },
      { id: "od-rkl", coords: [84.85, 22.26], name: { en: "Rourkela (Sundargarh)", bn: "রাউরকেলা", hi: "राउरकेला" }, info: { en: "Steel City · NIT Rourkela & Birsa Munda Hockey Stadium", bn: "ইস্পাত নগরী · এনআইটি রাউরকেলা ও হকি স্টেডিয়াম", hi: "इस्पात नगरी · NIT राउरकेला व हॉकी स्टेडियम" } },
      { id: "od-sbp", coords: [83.97, 21.47], name: { en: "Sambalpur", bn: "সম্বলপুর", hi: "संबलपुर" }, info: { en: "Hirakud Dam (world's longest earthen dam) · Sambalpuri Ikat", bn: "হীরাকুঁদ বাঁধ ও সম্বলপুরী শাড়ির কেন্দ্র", hi: "हीराकुंड बांध (विश्व का सबसे लंबा मिट्टी बांध) व संबलपुरी वस्त्र" } }
    ],
    rivers: [
      { id: "od-riv-mahanadi", name: { en: "Mahanadi River", bn: "মহানদী", hi: "महानदी" }, info: { en: "Flows past Hirakud Dam, Cuttack & delta into Bay of Bengal", bn: "হীরাকুঁদ বাঁধ ও কটক হয়ে বঙ্গোপসাগরে মেশে", hi: "हीराकुंड बांध व कटक होते हुए बंगाल की खाड़ी में मिलती है" }, path: [[83.86, 21.52], [84.65, 20.68], [85.88, 20.47], [86.72, 20.29]] },
      { id: "od-riv-brahmani", name: { en: "Brahmani River", bn: "ব্রাহ্মণী নদী", hi: "ब्राह्मणी नदी" }, info: { en: "Formed by Sankh & South Koel near Rourkela; nourishes Bhitarkanika", bn: "রাউরকেলার কাছে গঠিত হয়ে ভিতরকণিকা দিয়ে প্রবাহিত", hi: "राउरकेला के पास निर्मित होकर भितरकनिका में मिलती है" }, path: [[84.82, 22.22], [85.22, 20.92], [86.88, 20.72]] }
    ],
    parks: [
      { id: "od-np-simlipal", coords: [86.34, 21.85], name: { en: "Simlipal National Park", bn: "সিমলিপাল জাতীয় উদ্যান", hi: "सिमलीपाल राष्ट्रीय उद्यान" }, info: { en: "Mayurbhanj Biosphere Reserve · Rare Melanistic (Black) Tigers", bn: "ময়ূরভঞ্জ · বিরল কালো ডোরাকাটা বাঘ (Melanistic Tiger)", hi: "मयूरभंज · दुर्लभ काले बाघों (Melanistic Tigers) के लिए प्रसिद्ध" } },
      { id: "od-np-bhitarkanika", coords: [86.87, 20.71], name: { en: "Bhitarkanika National Park", bn: "ভিতরকণিকা জাতীয় উদ্যান", hi: "भितरकनिका राष्ट्रीय उद्यान" }, info: { en: "Kendrapara mangroves · Saltwater Crocodiles & Gahirmatha Olive Ridley", bn: "লোনা জলের কুমির ও গহিরমাথা অলিভ রিডলে কচ্ছপের বাসস্থান", hi: "खारे पानी के मगरमच्छ व ओलिव रिडले कछुओं का निवास" } },
      { id: "od-np-chilika", coords: [85.32, 19.72], name: { en: "Chilika Lake (Nalabana)", bn: "চিল্কা হ্রদ পাখিরালয়", hi: "चिल्का झील अभयारण्य" }, info: { en: "Asia's largest brackish lagoon · Irrawaddy Dolphins", bn: "এশিয়ার বৃহত্তম উপহ্রদ ও ইরাবতী ডলফিন", hi: "एशिया की सबसे बड़ी खारे पानी की झील · इरावदी डॉल्फिन" } }
    ]
  },

  "Assam": {
    districts: [
      { id: "as-dis", coords: [91.79, 26.14], isCapital: true, name: { en: "Dispur (Guwahati)", bn: "দিসপুর (গুয়াহাটি)", hi: "दिसपुर (गुवाहाटी)" }, info: { en: "State Capital · Kamakhya Temple & Gateway to North-East", bn: "রাজধানী · কামাখ্যা মন্দির ও উত্তর-পূর্ব ভারতের প্রবেশদ্বার", hi: "राजधानी · कामाख्या मंदिर व पूर्वोत्तर भारत का प्रवेश द्वार" } },
      { id: "as-dbr", coords: [94.91, 27.47], name: { en: "Dibrugarh", bn: "ডিব্রুগড়", hi: "डिब्रूगढ़" }, info: { en: "Tea City of India on Brahmaputra · Bogibeel Bridge", bn: "ভারতের চা নগরী · বগীবিল সেতু ও তেল শোধনাগার", hi: "भारत की चाय नगरी · बोगीबील सेतु" } },
      { id: "as-maj", coords: [94.22, 26.95], name: { en: "Majuli", bn: "মাজুলী", hi: "माजुली" }, info: { en: "World's largest inhabited river island on Brahmaputra · Satra culture", bn: "ব্রহ্মপুত্রের বুকে বিশ্বের বৃহত্তম নদী-দ্বীপ · সত্র সংস্কৃতি", hi: "ब्रह्मपुत्र में विश्व का सबसे बड़ा नदी द्वीप" } },
      { id: "as-sil", coords: [92.78, 24.83], name: { en: "Silchar (Cachar)", bn: "শিলচর (কাছাড়)", hi: "सिलचर (कछार)" }, info: { en: "Barak Valley hub · NIT Silchar", bn: "বরাক উপত্যকার প্রধান শহর · এনআইটি শিলচর", hi: "बराक घाटी का प्रमुख केंद्र · NIT सिलचर" } }
    ],
    rivers: [
      { id: "as-riv-brahmaputra", name: { en: "Brahmaputra River", bn: "ব্রহ্মপুত্র নদ", hi: "ब्रह्मपुत्र नदी" }, info: { en: "Flows east-to-west through Upper Assam, Kaziranga, Guwahati & Dhubri", bn: "সাদিয়া থেকে ধুবড়ী পর্যন্ত আসামের বুক চিরে প্রবাহিত প্রধান নদ", hi: "सादिया से धुबरी तक असम की प्रमुख जीवनरेखा" }, path: [[95.36, 27.81], [94.25, 26.95], [93.35, 26.68], [91.74, 26.20], [89.98, 26.02]] },
      { id: "as-riv-barak", name: { en: "Barak River", bn: "বরাক নদী", hi: "बराक नदी" }, info: { en: "Flows through southern Barak Valley past Silchar & Karimganj", bn: "দক্ষিণ আসামের শিলচর ও করিমগঞ্জ হয়ে প্রবাহিত", hi: "दक्षिणी असम के सिलचर व करीमगंज से बहती है" }, path: [[93.02, 24.80], [92.78, 24.83], [92.35, 24.86]] }
    ],
    parks: [
      { id: "as-np-kaziranga", coords: [93.37, 26.65], name: { en: "Kaziranga National Park", bn: "কাজিরাঙ্গা জাতীয় উদ্যান", hi: "काजीरंगा राष्ट्रीय उद्यान" }, info: { en: "UNESCO World Heritage · Largest population of One-horned Rhino", bn: "ইউনেস্কো বিশ্ব ঐতিহ্য · একশৃঙ্গ গণ্ডারের বৃহত্তম আবাস", hi: "यूनेस्को धरोहर · एक सींग वाले गैंडों की सबसे बड़ी आबादी" } },
      { id: "as-np-manas", coords: [90.96, 26.72], name: { en: "Manas National Park", bn: "মানস জাতীয় উদ্যান", hi: "मानस राष्ट्रीय उद्यान" }, info: { en: "UNESCO Heritage & Tiger Reserve · Golden Langur & Pygmy Hog", bn: "ইউনেস্কো ঐতিহ্য ও ব্যাঘ্র প্রকল্প · সোনালি হনুমান", hi: "यूनेस्को धरोहर व टाइगर रिज़र्व · गोल्डन लंगूर" } },
      { id: "as-np-dibru", coords: [95.38, 27.60], name: { en: "Dibru-Saikhowa NP", bn: "ডিব্রু-সাইখোয়া জাতীয় উদ্যান", hi: "डिब्रू-सैखोवा राष्ट्रीय उद्यान" }, info: { en: "Tinsukia · Famous for Feral Horses & Gangetic Dolphins", bn: "তিনসুকিয়া · বন্য ঘোড়া ও নদীর পাখিরালয়", hi: "तिनसुकिया · जंगली घोड़ों के लिए प्रसिद्ध" } }
    ]
  },

  "Punjab": {
    districts: [
      { id: "pb-asr", coords: [74.87, 31.63], name: { en: "Amritsar", bn: "অমৃতসর", hi: "अमृतसर" }, info: { en: "Sri Harmandir Sahib (Golden Temple) · Jallianwala Bagh & Wagah", bn: "স্বর্ণমন্দির (হরমন্দির সাহিব) · জালিয়ানওয়ালাবাগ", hi: "स्वर्ण मंदिर (हरमंदिर साहिब) · जलियांवाला बाग" } },
      { id: "pb-ldh", coords: [75.86, 30.90], name: { en: "Ludhiana", bn: "লুধিয়ানা", hi: "लुधियाना" }, info: { en: "Manchester of India (hosiery/bicycles) · PAU Agricultural hub", bn: "ভারতের বস্ত্র ও সাইকেল শিল্পের কেন্দ্র · পাঞ্জাব কৃষি বিশ্ববিদ্যালয়", hi: "भारत का होजरी व साइकिल उद्योग केंद्र" } },
      { id: "pb-jal", coords: [75.58, 31.33], name: { en: "Jalandhar", bn: "জলন্ধর", hi: "जालंधर" }, info: { en: "India's top Sports Goods manufacturing hub", bn: "ভারতের ক্রীড়া সামগ্রী উৎপাদনের প্রধান কেন্দ্র", hi: "भारत का प्रमुख खेल सामग्री निर्माण केंद्र" } },
      { id: "pb-pat", coords: [76.39, 30.34], name: { en: "Patiala", bn: "পাতিয়ালা", hi: "पटियाला" }, info: { en: "NIS Sports Institute · Phulkari & Qila Mubarak", bn: "এনআইএস ক্রীড়া কেন্দ্র · ফুলকারি শিল্প", hi: "NIS खेल संस्थान · फुलकारी व किला मुबारक" } }
    ],
    rivers: [
      { id: "pb-riv-sutlej", name: { en: "Sutlej River", bn: "শতদ্রু (সতলজ) নদী", hi: "सतलुज नदी" }, info: { en: "Longest Punjab tributary; flows past Nangal, Ludhiana & Harike", bn: "নাঙ্গল ও লুধিয়ানা হয়ে হারিকে জলাভূমিতে বিয়াস নদীর সাথে মেশে", hi: "नांगल व लुधियाना होते हुए हरिके में ब्यास से मिलती है" }, path: [[76.38, 31.38], [75.86, 30.97], [75.00, 31.14], [74.56, 30.94]] },
      { id: "pb-riv-beas", name: { en: "Beas River", bn: "বিপাশা (বিয়াস) নদী", hi: "ब्यास नदी" }, info: { en: "Flows through Pathankot & Beas town; joins Sutlej at Harike", bn: "পাঠানকোট হয়ে হারিকে-তে শতদ্রুর সাথে মিলিত হয়", hi: "पठानकोट से बहती हुई हरिके में सतलुज से मिलती है" }, path: [[75.66, 31.98], [75.31, 31.51], [74.96, 31.17]] }
    ],
    parks: [
      { id: "pb-np-harike", coords: [74.96, 31.15], name: { en: "Harike Wetland & Sanctuary", bn: "হারিকে জলাভূমি ও অভয়ারণ্য", hi: "हरिके आर्द्रभूमि व अभयारण्य" }, info: { en: "Tarn Taran · Ramsar wetland at Beas–Sutlej confluence", bn: "বিয়াস-শতদ্রু সঙ্গমে রামসার জলাভূমি ও ইন্ডাস ডলফিন", hi: "ब्यास-सतलुज संगम पर रामसर आर्द्रभूमि व सिंधु डॉल्फिन" } },
      { id: "pb-np-abohar", coords: [74.08, 30.14], name: { en: "Abohar Wildlife Sanctuary", bn: "আবোহর বন্যপ্রাণী অভয়ারণ্য", hi: "अबोहर वन्यजीव अभयारण्य" }, info: { en: "Fazilka · Bishnoi community-protected Blackbuck sanctuary", bn: "বিষ্ণোই সম্প্রদায়ের সুরক্ষিত কৃষ্ণসার হরিণ অভয়ারণ্য", hi: "बिश्नोई समुदाय द्वारा संरक्षित काला हिरण अभयारण्य" } }
    ]
  },

  "Haryana": {
    districts: [
      { id: "hr-ggn", coords: [77.03, 28.46], name: { en: "Gurugram", bn: "গুরুগ্রাম", hi: "गुरुग्राम" }, info: { en: "Millennium City · International Solar Alliance HQ & IT hub", bn: "মিলেনিয়াম সিটি · আন্তর্জাতিক সৌর জোট (ISA) সদর দপ্তর", hi: "मिलेनियम सिटी · अंतर्राष्ट्रीय सौर गठबंधन (ISA) मुख्यालय" } },
      { id: "hr-krk", coords: [76.88, 29.97], name: { en: "Kurukshetra", bn: "কুরুক্ষেত্র", hi: "कुरुक्षेत्र" }, info: { en: "Land of Mahabharata & Bhagavad Gita · Brahma Sarovar", bn: "মহাভারত ও গীতার পুণ্যভূমি · ব্রহ্ম সরোবর", hi: "महाभारत व गीता की भूमि · ब्रह्म सरोवर" } },
      { id: "hr-pnp", coords: [76.97, 29.39], name: { en: "Panipat", bn: "পানিপথ", hi: "पानीपत" }, info: { en: "City of Weavers · Site of 3 historic Battles of Panipat", bn: "তাঁতের শহর · ঐতিহাসিক পানিপথের তিনটি যুদ্ধের ক্ষেত্র", hi: "बुनकरों का शहर · पानीपत के तीन ऐतिहासिक युद्धों की भूमि" } },
      { id: "hr-hsr", coords: [75.72, 29.15], name: { en: "Hisar", bn: "হিসার", hi: "हिसार" }, info: { en: "Steel City & near Rakhigarhi (largest Harappan site)", bn: "ইস্পাত নগরী · কাছেই সিন্ধু সভ্যতার রাখিগড়ী", hi: "इस्पात नगरी · निकट ही हड़प्पा स्थल राखीगढ़ी" } }
    ],
    rivers: [
      { id: "hr-riv-yamuna", name: { en: "Yamuna River (Eastern Border)", bn: "যমুনা নদী (পূর্ব সীমান্ত)", hi: "यमुना नदी (पूर्वी सीमा)" }, info: { en: "Forms eastern border of Haryana past Hathnikund Barrage", bn: "হাথনিকুণ্ড ব্যারেজ হয়ে হরিয়ানার পূর্ব সীমান্ত তৈরি করেছে", hi: "हथनीकुंड बैराज से होते हुए हरियाणा की पूर्वी सीमा बनाती है" }, path: [[77.56, 30.31], [77.26, 29.55], [77.15, 28.92], [77.48, 28.14]] },
      { id: "hr-riv-ghaggar", name: { en: "Ghaggar River", bn: "ঘর্ঘরা নদী", hi: "घग्गर नदी" }, info: { en: "Seasonal river flowing through Panchkula, Ambala & Sirsa", bn: "পঞ্চকুলা ও সিরসা হয়ে প্রবাহিত মৌসুমি নদী", hi: "पंचकूला, अंबाला व सिरसा से होकर बहने वाली मौसमी नदी" }, path: [[76.88, 30.71], [76.40, 30.08], [75.03, 29.54]] }
    ],
    parks: [
      { id: "hr-np-sultanpur", coords: [76.89, 28.46], name: { en: "Sultanpur National Park", bn: "সুলতানপুর জাতীয় উদ্যান", hi: "सुल्तानपुर राष्ट्रीय उद्यान" }, info: { en: "Gurugram · Ramsar wetland famous for winter migratory birds", bn: "গুরুগ্রাম · রামসার জলাভূমি ও পরিযায়ী পাখির আবাস", hi: "गुरुग्राम · रामसर आर्द्रभूमि व प्रवासी पक्षियों के लिए प्रसिद्ध" } },
      { id: "hr-np-kalesar", coords: [77.54, 30.35], name: { en: "Kalesar National Park", bn: "কালেসর জাতীয় উদ্যান", hi: "कलेसर राष्ट्रीय उद्यान" }, info: { en: "Yamunanagar Shivalik foothills · Sal forest & Leopards", bn: "যমুনানগর · শিবালিক পাহাড়ের শাল বন ও চিতাবাঘ", hi: "यमुनानगर · शिवालिक पहाड़ियों में साल वन" } }
    ]
  },

  "Himachal Pradesh": {
    districts: [
      { id: "hp-sml", coords: [77.17, 31.10], isCapital: true, name: { en: "Shimla", bn: "শিমলা", hi: "शिमला" }, info: { en: "Summer Capital · UNESCO Kalka-Shimla Mountain Railway", bn: "রাজধানী · ইউনেস্কো কালকা-শিমলা পার্বত্য রেল", hi: "राजधानी · यूनेस्को कालका-शिमला पर्वतीय रेल" } },
      { id: "hp-dh", coords: [76.32, 32.22], name: { en: "Dharamshala (Kangra)", bn: "ধর্মশালা (কাংড়া)", hi: "धर्मशाला (कांगड़ा)" }, info: { en: "Winter Capital · McLeod Ganj & high-altitude Cricket Stadium", bn: "শীতকালীন রাজধানী · ম্যাকলিওডগঞ্জ ও ক্রিকেট স্টেডিয়াম", hi: "शीतकालीन राजधानी · मैक्लोडगंज व क्रिकेट स्टेडियम" } },
      { id: "hp-mnl", coords: [77.19, 32.24], name: { en: "Kullu–Manali", bn: "কুল্লু–মানালি", hi: "कुल्लू-मनाली" }, info: { en: "Valley of Gods · Rohtang & Atal Tunnel gateway to Lahaul", bn: "দেবতাদের উপত্যকা · অটল টানেল ও রোহতাং পাস", hi: "देवताओं की घाटी · अटल टनल व रोहतांग दर्रा" } },
      { id: "hp-mnd", coords: [76.93, 31.71], name: { en: "Mandi", bn: "মান্ডি", hi: "मंडी" }, info: { en: "Chhoti Kashi on Beas River · IIT Mandi", bn: "বিয়াস নদীর তীরে 'ছোটি কাশী' · আইআইটি মান্ডি", hi: "ब्यास तट पर 'छोटी काशी' · IIT मंडी" } }
    ],
    rivers: [
      { id: "hp-riv-sutlej", name: { en: "Sutlej River", bn: "শতদ্রু নদী", hi: "सतलुज नदी" }, info: { en: "Enters via Shipki La (Kinnaur), feeds Bhakra Nangal reservoir", bn: "শিপকি লা গিরিপথ দিয়ে প্রবেশ করে ভাকরা বাঁধ পর্যন্ত প্রবাহিত", hi: "शिपकी ला दर्रे से प्रवेश कर भाखड़ा बांध तक बहती है" }, path: [[78.70, 31.80], [77.88, 31.52], [76.82, 31.34], [76.43, 31.41]] },
      { id: "hp-riv-beas", name: { en: "Beas River", bn: "বিপাশা (বিয়াস) নদী", hi: "ब्यास नदी" }, info: { en: "Rises near Rohtang Pass; flows through Manali, Kullu & Kangra", bn: "রোহতাং পাসের কাছে উৎপন্ন হয়ে কুল্লু-মানালি দিয়ে প্রবাহিত", hi: "रोहतांग दर्रे से निकलकर कुल्लू-मनाली व कांगड़ा से बहती है" }, path: [[77.22, 32.36], [77.11, 31.95], [76.50, 31.82], [75.95, 32.02]] }
    ],
    parks: [
      { id: "hp-np-ghnp", coords: [77.52, 31.76], name: { en: "Great Himalayan National Park", bn: "গ্রেট হিমালয়ান জাতীয় উদ্যান", hi: "ग्रेट हिमालयन नेशनल पार्क" }, info: { en: "Kullu · UNESCO Heritage · Snow Leopard & Western Tragopan", bn: "কুল্লু · ইউনেস্কো ঐতিহ্য · তুষার চিতা ও হিমালয়ান ট্র্যাগোPAN", hi: "कुल्लू · यूनेस्को धरोहर · हिम तेंदुआ व कस्तूरी मृग" } },
      { id: "hp-np-pin", coords: [78.02, 32.04], name: { en: "Pin Valley National Park", bn: "পিন ভ্যালি জাতীয় উদ্যান", hi: "पिन वैली राष्ट्रीय उद्यान" }, info: { en: "Spiti Cold Desert · Siberian Ibex & Snow Leopard", bn: "স্পিতি শীতল মরুভূমি · সাইবেরিয়ান আইবেক্স", hi: "स्पीति शीत मरुस्थल · हिम तेंदुआ व आइबेक्स" } }
    ]
  },

  "Uttarakhand": {
    districts: [
      { id: "uk-ddn", coords: [78.03, 30.32], isCapital: true, name: { en: "Dehradun", bn: "দেরাদুন", hi: "देहरादून" }, info: { en: "Winter Capital · Forest Research Institute (FRI) & IMA", bn: "শীতকালীন রাজধানী · ফরেস্ট রিসার্চ ইনস্টিটিউট", hi: "शीतकालीन राजधानी · वन अनुसंधान संस्थान (FRI) व IMA" } },
      { id: "uk-hw", coords: [78.16, 29.95], name: { en: "Haridwar", bn: "হরিদ্বার", hi: "हरिद्वार" }, info: { en: "Where Ganga enters the northern plains · Kumbh Mela site", bn: "যেখানে গঙ্গা সমভূমিতে প্রবেশ করে · কুম্ভমেলা স্থল", hi: "जहाँ गंगा मैदान में प्रवेश करती है · कुंभ मेला स्थल" } },
      { id: "uk-ntl", coords: [79.46, 29.38], name: { en: "Nainital", bn: "নৈনিতাল", hi: "नैनीताल" }, info: { en: "Lake District of India · Kumaon High Court seat", bn: "হ্রদের জেলা · কুমায়ুন অঞ্চলের হাইকোর্ট কেন্দ্র", hi: "झीलों का जिला · कुमाऊँ व नैनीताल उच्च न्यायालय" } },
      { id: "uk-chm", coords: [79.56, 30.55], name: { en: "Chamoli (Joshimath)", bn: "চামোলি (জোশীমঠ)", hi: "चमोली (जोशीमठ)" }, info: { en: "Badrinath & Valley of Flowers · Birthplace of Chipko Movement", bn: "বদ্রীনাথ ও ভ্যালি অব ফ্লাওয়ার্স · চিপকো আন্দোলনের পীঠস্থান", hi: "बद्रीनाथ व फूलों की घाटी · चिपको आंदोलन की जन्मभूमि" } }
    ],
    rivers: [
      { id: "uk-riv-ganga", name: { en: "Alaknanda – Bhagirathi (Ganga)", bn: "অলকনন্দা – ভাগীরথী (গঙ্গা)", hi: "अलकनंदा – भागीरथी (गंगा)" }, info: { en: "Meet at Devprayag to form River Ganga; Tehri Dam on Bhagirathi", bn: "দেবপ্রয়াগে ভাগীরথী ও অলকনন্দা মিলিত হয়ে গঙ্গা নামে প্রবাহিত", hi: "देवप्रयाग में भागीरथी व अलकनंदा मिलकर गंगा बनती हैं" }, path: [[78.94, 30.99], [78.48, 30.38], [78.60, 30.15], [78.29, 30.08], [78.16, 29.95]] },
      { id: "uk-riv-kali", name: { en: "Sharda (Kali) River", bn: "কালী / শারদা নদী", hi: "शारदा (काली) नदी" }, info: { en: "Eastern border river along Pithoragarh & Tanakpur", bn: "পূর্ব সীমান্ত বরাবর পিথোরাগড় ও তানকপুর হয়ে প্রবাহিত", hi: "पिथौरागढ़ व टनकपुर होते हुए पूर्वी सीमा बनाती है" }, path: [[80.40, 29.90], [80.22, 29.35], [80.11, 29.07]] }
    ],
    parks: [
      { id: "uk-np-corbett", coords: [78.92, 29.55], name: { en: "Jim Corbett National Park", bn: "জিম করবেট জাতীয় উদ্যান", hi: "जिम कॉर्बेट राष्ट्रीय उद्यान" }, info: { en: "Nainital-Pauri · India's 1st National Park (1936) & Project Tiger launch", bn: "ভারতের প্রথম জাতীয় উদ্যান (১৯৩৬) ও প্রজেক্ট টাইগারের সূচনা", hi: "भारत का पहला राष्ट्रीय उद्यान (1936) व प्रोजेक्ट टाइगर की शुरुआत" } },
      { id: "uk-np-vof", coords: [79.60, 30.73], name: { en: "Valley of Flowers & Nanda Devi", bn: "ভ্যালি অব ফ্লাওয়ার্স ও নন্দাদেবী", hi: "फूलों की घाटी व नंदा देवी" }, info: { en: "Chamoli · UNESCO World Heritage Alpine Meadow", bn: "ইউনেস্কো বিশ্ব ঐতিহ্য · বিরল হিমালয়ান পুষ্প উপত্যকা", hi: "यूनेस्को विश्व धरोहर · दुर्लभ अल्पाइन पुष्प घाटी" } },
      { id: "uk-np-rajaji", coords: [78.18, 30.05], name: { en: "Rajaji National Park", bn: "রাজাজি জাতীয় উদ্যান", hi: "राजाजी राष्ट्रीय उद्यान" }, info: { en: "Shivalik Terai near Haridwar · Wild Elephants & Tigers", bn: "হরিদ্বার-দেরাদুন · বন্য হাতি ও বাঘ", hi: "हरिद्वार-देहरादून · हाथी व बाघ संरक्षण केंद्र" } }
    ]
  },

  "Jammu and Kashmir": {
    districts: [
      { id: "jk-sgr", coords: [74.80, 34.08], isCapital: true, name: { en: "Srinagar", bn: "শ্রীনগর", hi: "श्रीनगर" }, info: { en: "Summer Capital · Dal Lake houseboats & Jhelum River", bn: "গ্রীষ্মকালীন রাজধানী · ডাল লেক ও ঝিলম নদী", hi: "ग्रीष्मकालीन राजधानी · डल झील व झेलम नदी" } },
      { id: "jk-jmu", coords: [74.86, 32.73], name: { en: "Jammu", bn: "জম্মু", hi: "जम्मू" }, info: { en: "Winter Capital (City of Temples) · Tawi River & Vaishno Devi", bn: "শীতকালীন রাজধানী · তাওয়ি নদী ও বৈষ্ণো দেবী", hi: "शीतकालीन राजधानी (मंदिरों का शहर) · वैष्णो देवी" } },
      { id: "jk-ant", coords: [75.15, 33.73], name: { en: "Anantnag (Pahalgam)", bn: "অনন্তনাগ (পহেলগাঁও)", hi: "अनंतनाग (पहलगाम)" }, info: { en: "Lidder Valley · Pampore-Anantnag Saffron (Kesar) bowl", bn: "লিডার উপত্যকা · পাম্পোর জাফরান ও অমরনাথ যাত্রা পথ", hi: "लिद्दर घाटी · केसर उत्पादन व अमरनाथ यात्रा मार्ग" } }
    ],
    rivers: [
      { id: "jk-riv-jhelum", name: { en: "Jhelum River", bn: "ঝিলম (বিতস্তা) নদী", hi: "झेलम नदी" }, info: { en: "Rises at Verinag; flows through Srinagar, Wular Lake & Baramulla", bn: "ভেরিনাগ থেকে উৎপন্ন হয়ে শ্রীনগর ও উলার হ্রদ হয়ে প্রবাহিত", hi: "वेरीनाग से निकलकर श्रीनगर व वुलर झील से होकर बहती है" }, path: [[75.24, 33.54], [74.80, 34.08], [74.58, 34.34], [74.34, 34.20]] },
      { id: "jk-riv-chenab", name: { en: "Chenab River", bn: "চন্দ্রভাগা (চেনাব) নদী", hi: "चनाब नदी" }, info: { en: "Flows across Kishtwar, Ramban & Reasi (Chenab Rail Bridge)", bn: "কিশ্তওয়ার ও রিয়াসি (বিশ্বের সর্বোচ্চ চেনাব রেল সেতু) দিয়ে প্রবাহিত", hi: "किश्तवाड़ व रियासी (विश्व का सबसे ऊँचा चनाब रेल पुल) से बहती है" }, path: [[75.76, 33.31], [75.23, 33.24], [74.82, 33.05]] }
    ],
    parks: [
      { id: "jk-np-dachigam", coords: [75.02, 34.14], name: { en: "Dachigam National Park", bn: "দাচিগাম জাতীয় উদ্যান", hi: "दाचीगाम राष्ट्रीय उद्यान" }, info: { en: "Near Srinagar · Last home of endangered Kashmir Stag (Hangul)", bn: "শ্রীনগরের কাছে · বিরল কাশ্মীরি হরিণ (হাঙ্গুল)-এর শেষ আবাস", hi: "श्रीनगर के निकट · दुर्लभ कश्मीरी हिरण (हंगुल) का आवास" } },
      { id: "jk-np-kishtwar", coords: [75.92, 33.48], name: { en: "Kishtwar National Park", bn: "কিশ্তওয়ার জাতীয় উদ্যান", hi: "किश्तवाड़ राष्ट्रीय उद्यान" }, info: { en: "High-altitude Himalayan park · Himalayan Brown Bear", bn: "উচ্চ হিমালয়ের উদ্যান · হিমালয়ান ব্রাউন বিয়ার", hi: "उच्च हिमालयी उद्यान · हिमालयी भूरा भालू" } }
    ]
  },

  "Ladakh": {
    districts: [
      { id: "la-leh", coords: [77.58, 34.15], isCapital: true, name: { en: "Leh", bn: "লেহ", hi: "लेह" }, info: { en: "Capital · High-altitude cold desert on Indus River · Pangong Tso", bn: "রাজধানী · সিন্ধু তীরে শীতল মরুভূমি ও প্যাংগং হ্রদ", hi: "राजधानी · सिंधु तट पर शीत मरुस्थल व पैंगोंग त्सो" } },
      { id: "la-kgl", coords: [76.13, 34.55], name: { en: "Kargil", bn: "কার্গিল", hi: "कारगिल" }, info: { en: "Suru Valley & Zojila gateway · Tiger Hill & Kargil War Memorial", bn: "সুরু উপত্যকা · জোজিলা পাস ও কার্গিল যুদ্ধ স্মারক", hi: "सुरु घाटी · ज़ोजिला दर्रा व कारगिल युद्ध स्मारक" } }
    ],
    rivers: [
      { id: "la-riv-indus", name: { en: "Indus River (Sindhu)", bn: "সিন্ধু নদ", hi: "सिंधु नदी" }, info: { en: "Enters Ladakh at Demchok; passes Leh & joins Zanskar at Nimmu", bn: "ডেমচোক দিয়ে প্রবেশ করে লেহ হয়ে নিমুতে জাঁস্কর নদীর সাথে মেশে", hi: "डेमचोक से प्रवेश कर लेह व निम्मू (ज़ांस्कर संगम) से बहती है" }, path: [[79.20, 32.95], [77.58, 34.11], [77.33, 34.16], [76.45, 34.55]] },
      { id: "la-riv-shyok", name: { en: "Shyok & Nubra Rivers", bn: "শ্যোক ও নুব্রা নদী", hi: "श्योक व नुब्रा नदी" }, info: { en: "Glacial rivers draining Karakoram & Siachen across Nubra Valley", bn: "সিয়াচেন ও কারাকোরাম থেকে নুব্রা উপত্যকা দিয়ে প্রবাহিত", hi: "सियाचिन व काराकोरम से नुब्रा घाटी होकर बहती हैं" }, path: [[77.55, 34.62], [77.25, 34.68], [76.82, 34.78]] }
    ],
    parks: [
      { id: "la-np-hemis", coords: [77.45, 33.92], name: { en: "Hemis National Park", bn: "হেমিস জাতীয় উদ্যান", hi: "हेमिस राष्ट्रीय उद्यान" }, info: { en: "India's largest National Park (4,400 sq km) · Snow Leopard Capital", bn: "ভারতের বৃহত্তম জাতীয় উদ্যান · তুষার চিতার রাজধানী", hi: "भारत का सबसे बड़ा राष्ट्रीय उद्यान · हिम तेंदुए की राजधानी" } }
    ]
  },

  "Delhi": {
    districts: [
      { id: "dl-nd", coords: [77.21, 28.61], isCapital: true, name: { en: "New Delhi", bn: "নতুন দিল্লি", hi: "नई दिल्ली" }, info: { en: "National Capital of India · Parliament, Rashtrapati Bhavan", bn: "ভারতের জাতীয় রাজধানী · সংসদ ভবন ও রাষ্ট্রপতি ভবন", hi: "भारत की राष्ट्रीय राजधानी · संसद व राष्ट्रपति भवन" } },
      { id: "dl-old", coords: [77.24, 28.66], name: { en: "Central / Old Delhi", bn: "পুরনো দিল্লি", hi: "पुरानी दिल्ली" }, info: { en: "UNESCO Red Fort, Jama Masjid & Chandni Chowk", bn: "ইউনেস্কো লালকেল্লা, জামা মসজিদ ও চাঁদনি চক", hi: "यूनेस्को लाल किला, जामा मस्जिद व चाँदनी चौक" } }
    ],
    rivers: [
      { id: "dl-riv-yamuna", name: { en: "Yamuna River", bn: "যমুনা নদী", hi: "यमुना नदी" }, info: { en: "Flows 22 km through NCT Delhi from Wazirabad to Okhla", bn: "দিল্লির পূর্ব অংশ দিয়ে ওয়াজিরাবাদ থেকে ওখলা পর্যন্ত প্রবাহিত", hi: "वजीराबाद से ओखला तक दिल्ली के पूर्वी हिस्से से बहती है" }, path: [[77.22, 28.80], [77.25, 28.66], [77.28, 28.56], [77.31, 28.53]] }
    ],
    parks: [
      { id: "dl-np-asola", coords: [77.22, 28.48], name: { en: "Asola Bhatti Wildlife Sanctuary", bn: "আসোলা ভাট্টি বন্যপ্রাণী অভয়ারণ্য", hi: "असोला भाटी वन्यजीव अभयारण्य" }, info: { en: "Southern Aravalli Ridge · Neeli Jheel & urban leopard corridor", bn: "আরাবল্লী রিজ বনাঞ্চল · নীল ঝিল ও বন্যপ্রাণী সংরক্ষণ", hi: "अरावली रिज क्षेत्र · नीली झील व शहरी वन्यजीव संरक्षण" } }
    ]
  },

  "Chhattisgarh": {
    districts: [
      { id: "cg-rpr", coords: [81.63, 21.25], isCapital: true, name: { en: "Raipur", bn: "রায়পুর", hi: "रायपुर" }, info: { en: "Capital · Rice Bowl & IIM/AIIMS/NIT hub", bn: "রাজধানী · ভারতের 'ধানের বাটি' ও প্রধান শিক্ষাকেন্দ্র", hi: "राजधानी · 'धान का कटोरा' व IIM/AIIMS केंद्र" } },
      { id: "cg-bhl", coords: [81.35, 21.19], name: { en: "Bhilai (Durg)", bn: "ভিলাই (দুর্গ)", hi: "भिलाई (दुर्ग)" }, info: { en: "Major Integrated Steel Plant (SAIL) · IIT Bhilai", bn: "বিখ্যাত ভিলাই ইস্পাত কারখানা (SAIL) ও আইআইটি ভিলাই", hi: "प्रसिद्ध भिलाई इस्पात संयंत्र (SAIL) व IIT भिलाई" } },
      { id: "cg-bsp", coords: [82.14, 22.08], name: { en: "Bilaspur", bn: "বিলাসপুর", hi: "बिलासपुर" }, info: { en: "SECR Railway HQ & High Court of Chhattisgarh", bn: "ছত্তিশগড় হাইকোর্ট ও দক্ষিণ-পূর্ব মধ্য রেলের সদর দপ্তর", hi: "छत्तीसगढ़ उच्च न्यायालय व SECR रेलवे मुख्यालय" } },
      { id: "cg-jdp", coords: [82.02, 19.07], name: { en: "Jagdalpur (Bastar)", bn: "জগদলপুর (বস্তার)", hi: "जगदलपुर (बस्तर)" }, info: { en: "Chitrakote Falls (Niagara of India) on Indravati River", bn: "ইন্দ্রাবতী নদীতে চিত্রকূট জলপ্রপাত (ভারতের নায়াগ্রা)", hi: "इंद्रावती नदी पर चित्रकोट जलप्रपात (भारत का नियाग्रा)" } }
    ],
    rivers: [
      { id: "cg-riv-mahanadi", name: { en: "Mahanadi River", bn: "মহানদী", hi: "महानदी" }, info: { en: "Rises at Sihawa Hills (Dhamtari); drains central Chhattisgarh plains", bn: "ধামতারির সিহাওয়া পাহাড় থেকে উৎপন্ন হয়ে রাজ্য অতিক্রম করে", hi: "धमतरी की सिहावा पहाड़ियों से निकलकर पूरे मैदान में बहती है" }, path: [[81.68, 20.25], [81.95, 21.02], [82.65, 21.65], [83.42, 21.65]] },
      { id: "cg-riv-indravati", name: { en: "Indravati River", bn: "ইন্দ্রাবতী নদী", hi: "इंद्रावती नदी" }, info: { en: "Lifeline of Bastar; forms famous Chitrakote Falls", bn: "বস্তার অঞ্চলের জীবনরেখা ও চিত্রকূট জলপ্রপাত", hi: "बस्तर की जीवनरेखा व चित्रकोट जलप्रपात" }, path: [[82.42, 19.12], [81.70, 19.21], [80.72, 19.05]] }
    ],
    parks: [
      { id: "cg-np-indravati", coords: [80.75, 19.12], name: { en: "Indravati National Park", bn: "ইন্দ্রাবতী জাতীয় উদ্যান", hi: "इंद्रावती राष्ट्रीय उद्यान" }, info: { en: "Bijapur · Last home of endangered Wild Asian Water Buffalo", bn: "বিজাপুর · বিরল বন্য জলমহিষ ও বাঘের অভয়ারণ্য", hi: "बीजापुर · दुर्लभ जंगली भैंसा व बाघ अभयारण्य" } },
      { id: "cg-np-kanger", coords: [81.94, 18.88], name: { en: "Kanger Valley National Park", bn: "কাঙ্গের ভ্যালি জাতীয় উদ্যান", hi: "कांगेर घाटी राष्ट्रीय उद्यान" }, info: { en: "Bastar · Limestone caves (Kutumsar) & State Bird Hill Myna", bn: "বস্তার · চুনাপাথরের গুহা ও পাহাড়ি ময়না", hi: "बस्तर · कुटुमसर गुफा व राज्य पक्षी पहाड़ी मैना" } }
    ]
  },

  "Jharkhand": {
    districts: [
      { id: "jh-rnc", coords: [85.31, 23.34], isCapital: true, name: { en: "Ranchi", bn: "রাঁচি", hi: "रांची" }, info: { en: "Capital (City of Waterfalls) · Hundru Falls & IIM Ranchi", bn: "রাজধানী (জলপ্রপাতের শহর) · হুড্রু জলপ্রপাত ও আইআইএম", hi: "राजधानी (झरनों का शहर) · हुंडरू जलप्रपात व IIM रांची" } },
      { id: "jh-jsh", coords: [86.20, 22.80], name: { en: "Jamshedpur", bn: "জামশেদপুর", hi: "जमशेदपुर" }, info: { en: "Steel City (Tata Steel, 1907) · Confluence of Subarnarekha & Kharkai", bn: "টাটা নগর · ভারতের প্রথম পরিকল্পিত ইস্পাত নগরী", hi: "टाटा नगर · भारत का पहला सुनियोजित इस्पात शहर" } },
      { id: "jh-dnb", coords: [86.43, 23.80], name: { en: "Dhanbad", bn: "ধানবাদ", hi: "धनबाद" }, info: { en: "Coal Capital of India · IIT (ISM) Dhanbad", bn: "ভারতের কয়লা রাজধানী · আইআইটি (আইএসএম) ধানবাদ", hi: "भारत की कोयला राजधानी · IIT (ISM) धनबाद" } },
      { id: "jh-deo", coords: [86.70, 24.48], name: { en: "Deoghar", bn: "দেওঘর", hi: "देवघर" }, info: { en: "Baidyanath Jyotirlinga pilgrimage · AIIMS Deoghar", bn: "বৈদ্যনাথ জ্যোতির্লিঙ্গ ধাম ও এইমস দেওঘর", hi: "बाबा बैद्यनाथ ज्योतिर्लिंग धाम व AIIMS देवघर" } }
    ],
    rivers: [
      { id: "jh-riv-damodar", name: { en: "Damodar River", bn: "দামোদর নদী", hi: "दामोदर नदी" }, info: { en: "Rises in Latehar (Chota Nagpur); flows through Ramgarh, Bokaro & Dhanbad", bn: "ছোটনাগপুর মালভূমি থেকে বোকারো ও ধানবাদ হয়ে প্রবাহিত", hi: "छोटानागपुर पठार से बोकारो व धनबाद होते हुए बहती है" }, path: [[84.65, 23.70], [85.52, 23.63], [86.15, 23.76], [86.78, 23.68]] },
      { id: "jh-riv-subarnarekha", name: { en: "Subarnarekha River", bn: "সুবর্ণরেখা নদী", hi: "स्वर्णरेखा नदी" }, info: { en: "Originates near Ranchi (Nagri); passes Hundru Falls & Jamshedpur", bn: "রাঁচির কাছে উৎপন্ন হয়ে হুড্রু জলপ্রপাত ও জামশেদপুর ছুঁয়ে যায়", hi: "रांची के पास से निकलकर हुंडरू जलप्रपात व जमशेदपुर से बहती है" }, path: [[85.22, 23.31], [85.66, 23.45], [86.20, 22.82], [86.56, 22.25]] }
    ],
    parks: [
      { id: "jh-np-betla", coords: [84.19, 23.88], name: { en: "Betla (Palamau) National Park", bn: "বেতলা জাতীয় উদ্যান", hi: "बेतला राष्ट्रीय उद्यान" }, info: { en: "Latehar · One of the first 9 Project Tiger reserves (1973)", bn: "লাতেহার · ভারতের প্রথমদিকের অন্যতম ব্যাঘ্র প্রকল্প (১৯৭৩)", hi: "लातेहार · भारत के प्रारंभिक टाइगर रिज़र्व (1973) में से एक" } },
      { id: "jh-np-dalma", coords: [86.22, 22.90], name: { en: "Dalma Wildlife Sanctuary", bn: "দলমা বন্যপ্রাণী অভয়ারণ্য", hi: "दलमा वन्यजीव अभयारण्य" }, info: { en: "Near Jamshedpur · Famous Asian Elephant migration corridor", bn: "জামশেদপুরের কাছে · বন্য হাতির বিচরণ ভূমি", hi: "जमशेदपुर के निकट · एशियाई हाथियों का प्रमुख क्षेत्र" } }
    ]
  },

  "Goa": {
    districts: [
      { id: "ga-pnj", coords: [73.83, 15.50], isCapital: true, name: { en: "Panaji (North Goa)", bn: "পানাজি (উত্তর গোয়া)", hi: "पणजी (उत्तरी गोवा)" }, info: { en: "State Capital on Mandovi River · UNESCO Churches of Old Goa nearby", bn: "রাজধানী · মান্ডবী নদীর তীরে ও কাছেই ওল্ড গোয়া গির্জা", hi: "राजधानी · मांडोवी नदी तट पर व निकट ही ओल्ड गोवा चर्च" } },
      { id: "ga-mrg", coords: [73.96, 15.27], name: { en: "Margao (South Goa)", bn: "মাদগাঁও (দক্ষিণ গোয়া)", hi: "मडगाँव (दक्षिणी गोवा)" }, info: { en: "Commercial & Konkan Railway hub · Mormugao Port nearby", bn: "বাণিজ্য কেন্দ্র · মরমুগাঁও বন্দর ও কোলভা সৈকত", hi: "वाणिज्यिक केंद्र · मोरमुगाँव बंदरगाह व कोंकण रेलवे जंक्शन" } }
    ],
    rivers: [
      { id: "ga-riv-mandovi", name: { en: "Mandovi (Mahadayi) River", bn: "মান্ডবী নদী", hi: "मांडोवी नदी" }, info: { en: "Lifeline of North Goa; Dudhsagar Falls lies on its upper basin", bn: "উত্তর গোয়ার প্রধান নদী · দুধসাগর জলপ্রপাত", hi: "उत्तरी गोवा की जीवनरेखा · दूधसागर जलप्रपात" }, path: [[74.26, 15.32], [74.02, 15.48], [73.80, 15.49]] },
      { id: "ga-riv-zuari", name: { en: "Zuari River", bn: "জুয়ারী নদী", hi: "ज़ुआरी नदी" }, info: { en: "Largest tidal river in Goa; meets Arabian Sea at Mormugao", bn: "গোয়ার দীর্ঘতম জোয়ার-ভাটা নদী", hi: "गोवा की सबसे लंबी ज्वारीय नदी" }, path: [[74.22, 15.16], [73.96, 15.35], [73.80, 15.42]] }
    ],
    parks: [
      { id: "ga-np-mollem", coords: [74.24, 15.36], name: { en: "Bhagwan Mahaveer (Mollem) NP", bn: "ভগবান মহাবীর (মোল্লেম) উদ্যান", hi: "भगवान महावीर (मोल्लेम) उद्यान" }, info: { en: "Western Ghats · Houses spectacular Dudhsagar Falls", bn: "পশ্চিমঘাট · বিখ্যাত দুধসাগর জলপ্রপাত এই উদ্যানের ভেতরেই", hi: "पश्चिमी घाट · प्रसिद्ध दूधसागर जलप्रपात यहाँ स्थित है" } }
    ]
  },

  "Sikkim": {
    districts: [
      { id: "sk-gtk", coords: [88.61, 27.33], isCapital: true, name: { en: "Gangtok", bn: "গ্যাংটক", hi: "गंगटोक" }, info: { en: "Capital · Rumtek Monastery, MG Marg & Nathu La pass gateway", bn: "রাজধানী · রুমটেক মঠ ও নাথু লা গিরিপথের প্রবেশদ্বার", hi: "राजधानी · रुमटेक मठ व नाथू ला दर्रे का मार्ग" } },
      { id: "sk-gyal", coords: [88.26, 27.29], name: { en: "Gyalshing (Pelling)", bn: "গিয়ালশিং (পেলিং)", hi: "ग्यालशिंग (पेलिंग)" }, info: { en: "West Sikkim · Close views of Mt. Kangchenjunga & Pemayangtse", bn: "পশ্চিম সিকিম · কাঞ্চনজঙ্ঘার দৃশ্য ও পেমায়াংতসে মঠ", hi: "पश्चिम सिक्किम · कंचनजंगा के मनोरम दृश्य" } }
    ],
    rivers: [
      { id: "sk-riv-teesta", name: { en: "Teesta River", bn: "তিস্তা নদী", hi: "तीस्ता नदी" }, info: { en: "Rises from Tso Lhamo Lake (North Sikkim); joined by Rangeet at Triveni", bn: "উত্তর সিকিমের সো লামো হ্রদ থেকে উৎপন্ন হয়ে রঙ্গীতের সাথে মেশে", hi: "त्सो ल्हामो झील से निकलकर रंगीत नदी से मिलती है" }, path: [[88.68, 27.78], [88.53, 27.51], [88.49, 27.18]] }
    ],
    parks: [
      { id: "sk-np-khanch", coords: [88.35, 27.67], name: { en: "Khangchendzonga National Park", bn: "কাঞ্চনজঙ্ঘা জাতীয় উদ্যান", hi: "कंचनजंगा राष्ट्रीय उद्यान" }, info: { en: "India's 1st UNESCO 'Mixed' Heritage Site · 3rd highest peak", bn: "ভারতের প্রথম ইউনেস্কো 'মিশ্র' ঐতিহ্য স্থান · কাঞ্চনজঙ্ঘা", hi: "भारत का पहला यूनेस्को 'मिश्रित' विरासत स्थल" } }
    ]
  },

  "Arunachal Pradesh": {
    districts: [
      { id: "ar-ita", coords: [93.61, 27.08], isCapital: true, name: { en: "Itanagar", bn: "ইটানগর", hi: "ईटानगर" }, info: { en: "State Capital · Ita Fort, Ganga Lake & NIT Arunachal", bn: "রাজধানী · ইটা দুর্গ ও গঙ্গা হ্রদ", hi: "राजधानी · ईटा किला व गंगा झील" } },
      { id: "ar-twg", coords: [91.86, 27.59], name: { en: "Tawang", bn: "তাওয়াং", hi: "तवांग" }, info: { en: "World's 2nd largest Buddhist Monastery · Sela Pass & Bum La", bn: "বিশ্বের দ্বিতীয় বৃহত্তম বৌদ্ধ মঠ · সেলা পাস", hi: "विश्व का दूसरा सबसे बड़ा बौद्ध मठ · सेला दर्रा" } },
      { id: "ar-pas", coords: [95.33, 28.07], name: { en: "Pasighat (East Siang)", bn: "পাসিঘাট", hi: "पासीघाट" }, info: { en: "Oldest town in Arunachal · Where Siang enters plains", bn: "অরুণাচলের প্রাচীনতম শহর · সিয়াং নদীর সমভূমি প্রবেশস্থল", hi: "अरुणाचल का सबसे पुराना शहर · सियांग नदी का मैदानी प्रवेश" } }
    ],
    rivers: [
      { id: "ar-riv-siang", name: { en: "Siang (Dihang / Brahmaputra)", bn: "সিয়াং (দিহং) নদী", hi: "सियांग (दिहांग) नदी" }, info: { en: "Yarlung Tsangpo enters India near Gelling as Siang River", bn: "সাংপো নদী গিলিং দিয়ে সিয়াং নামে ভারতে প্রবেশ করে", hi: "सांगपो नदी सियांग नाम से भारत में प्रवेश करती है" }, path: [[94.88, 29.02], [95.02, 28.58], [95.33, 28.07]] },
      { id: "ar-riv-lohit", name: { en: "Lohit River", bn: "লোহিত নদী", hi: "लोहित नदी" }, info: { en: "Eastern tributary of Brahmaputra past Tezu & Parashuram Kund", bn: "তেজু ও পরশুরাম কুণ্ড হয়ে ব্রহ্মপুত্রে মেশে", hi: "तेजू व परशुराम कुंड होते हुए ब्रह्मपुत्र में मिलती है" }, path: [[96.88, 28.12], [96.36, 27.88], [95.88, 27.82]] }
    ],
    parks: [
      { id: "ar-np-namdapha", coords: [96.48, 27.50], name: { en: "Namdapha National Park", bn: "নামদফা জাতীয় উদ্যান", hi: "नामदफा राष्ट्रीय उद्यान" }, info: { en: "Changlang · Only park globally with 4 big cats (Tiger, Leopard, Snow & Clouded)", bn: "বিশ্বের একমাত্র উদ্যান যেখানে ৪ প্রজাতির বড় বিড়াল (বাঘ, চিতা, তুষার চিতা ও ক্লাউডেড লেপার্ড) আছে", hi: "विश्व का एकमात्र उद्यान जहाँ चारों बड़ी बिल्लियाँ पाई जाती हैं" } },
      { id: "ar-np-mouling", coords: [94.82, 28.56], name: { en: "Mouling National Park", bn: "মৌলিং জাতীয় উদ্যান", hi: "मौलिंग राष्ट्रीय उद्यान" }, info: { en: "Upper Siang · Takin & Red Panda rich cloud forests", bn: "আপার সিয়াং · রেড পাণ্ডা ও দুর্লভ অরণ্য", hi: "अपर सियांग · रेड पांडा व क्लाउड वन" } }
    ]
  },

  "Meghalaya": {
    districts: [
      { id: "ml-shl", coords: [91.89, 25.58], isCapital: true, name: { en: "Shillong", bn: "শিলং", hi: "शिलॉन्ग" }, info: { en: "Capital (Scotland of the East) · Rock music, IIM Shillong & Umiam Lake", bn: "রাজধানী (প্রাচ্যের স্কটল্যান্ড) · উমিয়াম হ্রদ ও আইআইএম শিলং", hi: "राजधानी (पूर्व का स्कॉटलैंड) · उमियम झील व IIM शिलॉन्ग" } },
      { id: "ml-chr", coords: [91.73, 25.27], name: { en: "Cherrapunji & Mawsynram", bn: "চেরাপুঞ্জি ও মৌসিনরাম", hi: "चेरापूंजी व मौसिनराम" }, info: { en: "Wettest places on Earth · UNESCO Living Root Bridges", bn: "পৃথিবীর সর্বাধিক বৃষ্টিপাত অঞ্চল · জীবন্ত শিকড়ের সেতু", hi: "पृथ्वी के सर्वाधिक वर्षा वाले क्षेत्र · लिविंग रूट ब्रिज" } },
      { id: "ml-tur", coords: [90.22, 25.51], name: { en: "Tura (West Garo Hills)", bn: "তুরা (পশ্চিম গারো পাহাড়)", hi: "तुरा (पश्चिम गारो हिल्स)" }, info: { en: "Largest town in Garo Hills · Near Nokrek Biosphere Reserve", bn: "গারো পাহাড়ের প্রধান কেন্দ্র · নকরেক জীবাণ্ডল সংলগ্ন", hi: "गारो हिल्स का प्रमुख नगर · नोकरेक बायोस्फीयर निकट" } }
    ],
    rivers: [
      { id: "ml-riv-umngot", name: { en: "Umngot (Dawki) & Simsang", bn: "উমঙ্গট (দাউকি) নদী", hi: "उमंगोट (दावकी) नदी" }, info: { en: "Crystal-clear Umngot river in Jaintia–Khasi foothills", bn: "দাউকির কাঁচের মতো স্বচ্ছ জলের নদী উমঙ্গট", hi: "दावकी में अपने कांच जैसे पारदर्शी जल के लिए प्रसिद्ध" }, path: [[92.05, 25.44], [92.02, 25.24], [92.01, 25.18]] }
    ],
    parks: [
      { id: "ml-np-nokrek", coords: [90.35, 25.46], name: { en: "Nokrek National Park", bn: "নকরেক জাতীয় উদ্যান", hi: "नोकरेक राष्ट्रीय उद्यान" }, info: { en: "UNESCO Biosphere Reserve · Red Panda & Wild Citrus genetic pool", bn: "ইউনেস্কো বায়োস্ফিয়ার রিজার্ভ · রেড পাণ্ডা ও বন্য লেবুর আদি ভূমি", hi: "यूनेस्को बायोस्फीयर · रेड पांडा व जंगली नींबू प्रजातियों का केंद्र" } },
      { id: "ml-np-balpakram", coords: [90.85, 25.22], name: { en: "Balpakram National Park", bn: "বালপাকরাম জাতীয় উদ্যান", hi: "बालपक्रम राष्ट्रीय उद्यान" }, info: { en: "South Garo Hills · Grand Canyon of Meghalaya & Elephants", bn: "দক্ষিণ গারো পাহাড় · মেঘালয়ের গ্র্যান্ড ক্যানিয়ন", hi: "दक्षिण गारो हिल्स · मेघालय का ग्रैंड कैनियन" } }
    ]
  },

  "Manipur": {
    districts: [
      { id: "mn-imp", coords: [93.94, 24.82], isCapital: true, name: { en: "Imphal", bn: "ইম্ফল", hi: "इंफाल" }, info: { en: "Capital · Kangla Fort, Ima Keithel (All-Women Market) & Polo birthplace", bn: "রাজধানী · কাংলা দুর্গ ও মহিলা পরিচালিত ইমা কৈথেল বাজার", hi: "राजधानी · कांगला किला व महिला-संचालित इमा कैथेल बाजार" } },
      { id: "mn-bis", coords: [93.78, 24.53], name: { en: "Bishnupur (Moirang)", bn: "বিষ্ণুপুর (মৈরাং)", hi: "बिष्णुपुर (मोइरांग)" }, info: { en: "INA Flag Memorial (1944) & Loktak Lake", bn: "মৈরাং আইএনএ স্মৃতিসৌধ ও লোকতাক হ্রদ", hi: "INA स्मारक व लोकतक झील क्षेत्र" } }
    ],
    rivers: [
      { id: "mn-riv-barak", name: { en: "Barak & Imphal Rivers", bn: "বরাক ও ইম্ফল নদী", hi: "बराक व इंफाल नदी" }, info: { en: "Imphal feeds Loktak basin while Barak drains western hills", bn: "ইম্ফল নদী উপত্যকা দিয়ে ও বরাক নদী পশ্চিম পাহাড় দিয়ে প্রবাহিত", hi: "इंफाल नदी घाटी से और बराक पश्चिमी पहाड़ियों से बहती है" }, path: [[93.95, 25.10], [93.94, 24.80], [93.86, 24.48]] }
    ],
    parks: [
      { id: "mn-np-keibul", coords: [93.82, 24.48], name: { en: "Keibul Lamjao National Park", bn: "কেইবুল লামজাও জাতীয় উদ্যান", hi: "केइबुल लामजाओ राष्ट्रीय उद्यान" }, info: { en: "World's ONLY floating National Park (Loktak phumdis) · Sangai Deer", bn: "বিশ্বের একমাত্র ভাসমান জাতীয় উদ্যান · বিরল সাংগাই হরিণ", hi: "विश्व का एकमात्र तैरता हुआ राष्ट्रीय उद्यान · संगाई हिरण" } }
    ]
  },

  "Mizoram": {
    districts: [
      { id: "mz-ajl", coords: [92.72, 23.73], isCapital: true, name: { en: "Aizawl", bn: "আইজল", hi: "आइज़ोल" }, info: { en: "State Capital perched on steep ridges · Durtlang Hills", bn: "পাহাড়ি শৈলশিরার ওপর অবস্থিত রাজধানী শহর", hi: "पहाड़ी चोटियों पर बसी राजधानी नगरी" } },
      { id: "mz-lng", coords: [92.75, 22.88], name: { en: "Lunglei", bn: "লুংলেই", hi: "लुंगलेई" }, info: { en: "2nd largest town · Gateway to Phawngpui Blue Mountain", bn: "দ্বিতীয় বৃহত্তম শহর · ফাংপুই পর্বতের প্রবেশদ্বার", hi: "दूसरा सबसे बड़ा शहर · फांगपुई पर्वत मार्ग" } }
    ],
    rivers: [
      { id: "mz-riv-chhimtuipui", name: { en: "Chhimtuipui (Kaladan) & Tlawng", bn: "কালাদান ও ত্লং নদী", hi: "कालादान व त्लांग नदी" }, info: { en: "Tlawng flows north past Aizawl; Kaladan drains south Mizoram", bn: "ত্লং উত্তরমুখী এবং কালাদান দক্ষিণ মিজোরামের প্রধান নদী", hi: "त्लांग उत्तर की ओर व कालादान दक्षिण मिज़ोरम में बहती है" }, path: [[92.95, 22.85], [92.94, 22.50], [92.92, 22.18]] }
    ],
    parks: [
      { id: "mz-np-murlen", coords: [93.29, 23.62], name: { en: "Murlen National Park", bn: "মুরলেন জাতীয় উদ্যান", hi: "मुरलेन राष्ट्रीय उद्यान" }, info: { en: "Champhai · Dense canopy forest near Indo-Myanmar border", bn: "চাম্পাই · ঘন চিরসবুজ অরণ্য ও হুলক গিবন", hi: "चम्फाई · घना वन व हूलॉक गिबन आवास" } },
      { id: "mz-np-phawngpui", coords: [93.04, 22.63], name: { en: "Phawngpui (Blue Mountain) NP", bn: "ফাংপুই নীল পর্বত উদ্যান", hi: "फांगपुई ब्लू माउंटेन पार्क" }, info: { en: "Highest peak of Mizoram (2,157 m) · Rare Blyth's Tragopan", bn: "মিজোরামের সর্বোচ্চ শৃঙ্গ · অর্কিড ও বিরল পাখি", hi: "मिज़ोरम की सबसे ऊँची चोटी · ऑर्किड व दुर्लभ पक्षी" } }
    ]
  },

  "Nagaland": {
    districts: [
      { id: "nl-koh", coords: [94.11, 25.67], isCapital: true, name: { en: "Kohima", bn: "কোহিমা", hi: "कोहिमा" }, info: { en: "Capital · WWII Cemetery & Kisama Hornbill Festival venue", bn: "রাজধানী · দ্বিতীয় বিশ্বযুদ্ধের সমাধিক্ষেত্র ও হর্নবিল উৎসব", hi: "राजधानी · द्वितीय विश्व युद्ध स्मारक व हॉर्नबिल महोत्सव" } },
      { id: "nl-dmp", coords: [93.73, 25.91], name: { en: "Dimapur", bn: "ডিমাপুর", hi: "दीमापुर" }, info: { en: "Commercial gateway, airport & ancient Kachari Rajbari ruins", bn: "বাণিজ্য কেন্দ্র, বিমানবন্দর ও প্রাচীন কাছারি রাজবাড়ী", hi: "वाणिज्यिक प्रवेश द्वार व प्राचीन कछारी राजबाड़ी" } }
    ],
    rivers: [
      { id: "nl-riv-doyang", name: { en: "Doyang & Dhansiri Rivers", bn: "দোয়াং ও ধনসিরি নদী", hi: "दोयांग व धनसिरी नदी" }, info: { en: "Doyang hosts famous Amur Falcon roosting stopover every autumn", bn: "দোয়াং জলাধারে প্রতি শরতে হাজার হাজার আমুর ফ্যালকন পাখি আসে", hi: "दोयांग क्षेत्र प्रसिद्ध अमूर फाल्कन पक्षियों का पड़ाव है" }, path: [[94.38, 26.02], [94.18, 26.22], [93.92, 26.35]] }
    ],
    parks: [
      { id: "nl-np-ntangki", coords: [93.52, 25.56], name: { en: "Ntangki National Park", bn: "নাটাংকি জাতীয় উদ্যান", hi: "नटांगकी राष्ट्रीय उद्यान" }, info: { en: "Peren · Western Hoolock Gibbon & Mithun habitat", bn: "পেরেন · হুলক গিবন ও রাজ্য পশু মিথুনের আবাস", hi: "पेरेन · हूलॉक गिबन व मिथुन का प्राकृतिक आवास" } }
    ]
  },

  "Tripura": {
    districts: [
      { id: "tr-agt", coords: [91.29, 23.83], isCapital: true, name: { en: "Agartala", bn: "আগরতলা", hi: "अगरतला" }, info: { en: "Capital · Ujjayanta Palace, Sepahijala & Akhaura rail link", bn: "রাজধানী · উজ্জয়ন্ত প্রাসাদ ও এনআইটি আগরতলা", hi: "राजधानी · उज्जयंत महल व NIT अगरतला" } },
      { id: "tr-udp", coords: [91.49, 23.53], name: { en: "Udaipur (Gomati)", bn: "উদয়পুর (গোমতী)", hi: "उदयपुर (गोमती)" }, info: { en: "Tripura Sundari Shakti Peetha & Neermahal Water Palace", bn: "ত্রিপুরাসুন্দরী মন্দির ও রুদ্রসাগরের নীরমহল জলপ্রাসাদ", hi: "त्रिपुरसुंदरी मंदिर व नीरमहल जल महल" } }
    ],
    rivers: [
      { id: "tr-riv-gomati", name: { en: "Gomati (Gumti) River", bn: "গোমতী নদী", hi: "गोमती नदी" }, info: { en: "Largest river in Tripura; Dumbur Lake (Tirthamukh) to Udaipur", bn: "ত্রিপুরার প্রধান নদী · ডম্বুর হ্রদ থেকে উদয়পুর হয়ে প্রবাহিত", hi: "त्रिपुरा की सबसे लंबी नदी · डंबूर झील से उदयपुर होकर बहती है" }, path: [[91.85, 23.52], [91.49, 23.53], [91.26, 23.46]] }
    ],
    parks: [
      { id: "tr-np-clouded", coords: [91.32, 23.66], name: { en: "Clouded Leopard National Park", bn: "ক্লাউডেড লেপার্ড জাতীয় উদ্যান", hi: "क्लाउडेड लेपर्ड नेशनल पार्क" }, info: { en: "Sepahijala · Dedicated sanctuary for Tripura's State Animal", bn: "সিপাহীজলা · ত্রিপুরার রাজ্য পশু মেঘলা চিতার বিশেষ অভয়ারণ্য", hi: "सिपाहीजला · त्रिपुरा के राज्य पशु क्लाउडेड लेपर्ड का आवास" } },
      { id: "tr-np-trishna", coords: [91.44, 23.29], name: { en: "Bison (Rajbari) National Park", bn: "বাইসন (রাজবাড়ী) জাতীয় উদ্যান", hi: "बाइसन (राजबाड़ी) राष्ट्रीय उद्यान" }, info: { en: "Trishna Sanctuary · Famous for Indian Gaur (Bison)", bn: "তৃষ্ণা অভয়ারণ্য · ভারতীয় গৌর (বাইসন)-এর আবাস", hi: "तृष्णा अभयारण्य · भारतीय गौर (बाइसन) हेतु प्रसिद्ध" } }
    ]
  },

  "Andaman and Nicobar Islands": {
    districts: [
      { id: "an-pb", coords: [92.73, 11.62], isCapital: true, name: { en: "Sri Vijaya Puram (Port Blair)", bn: "শ্রী বিজয়া পুরম (পোর্ট ব্লেয়ার)", hi: "श्री विजय पुरम (पोर्ट ब्लेयर)" }, info: { en: "UT Capital · Cellular Jail National Memorial & Ross Island", bn: "রাজধানী · ঐতিহাসিক সেলুলার জেল ও রস দ্বীপ", hi: "राजधानी · ऐतिहासिक सेल्यूलर जेल व रॉस द्वीप" } }
    ],
    rivers: [
      { id: "an-riv-kalpong", name: { en: "Kalpong River", bn: "কাল্পং নদী", hi: "कल्पोंग नदी" }, info: { en: "Only major river in North Andaman (Kalpong Hydro Project)", bn: "উত্তর আন্দামানের একমাত্র প্রধান নদী ও জলবিদ্যুৎ প্রকল্প", hi: "उत्तरी अंडमान की एकमात्र प्रमुख नदी" }, path: [[92.98, 13.18], [92.96, 13.26], [92.94, 13.34]] }
    ],
    parks: [
      { id: "an-np-mahatma", coords: [92.65, 11.59], name: { en: "Mahatma Gandhi Marine NP", bn: "মহাত্মা গান্ধী সামুদ্রিক উদ্যান", hi: "महात्मा गांधी मरीन पार्क" }, info: { en: "Wandoor · 15 islands with coral reefs & sea turtles", bn: "ওয়ান্ডুর · প্রবাল প্রাচীর ও সামুদ্রিক কচ্ছপ সংরক্ষণ", hi: "वांडूर · प्रवाल भित्तियाँ व समुद्री कछुआ संरक्षण" } },
      { id: "an-np-saddle", coords: [93.00, 13.16], name: { en: "Saddle Peak National Park", bn: "স্যাডল পিক জাতীয় উদ্যান", hi: "सैडल पीक राष्ट्रीय उद्यान" }, info: { en: "Highest peak of Andaman & Nicobar Archipelago (732 m)", bn: "আন্দামান ও নিকোবর দ্বীপপুঞ্জের সর্বোচ্চ শৃঙ্গ", hi: "अंडमान-निकोबार द्वीप समूह का सर्वोच्च शिखर" } }
    ]
  },

  "Chandigarh": {
    districts: [
      { id: "ch-chd", coords: [76.78, 30.73], isCapital: true, name: { en: "Chandigarh City", bn: "চণ্ডীগড়", hi: "चंडीगढ़" }, info: { en: "Joint Capital of Punjab & Haryana · UNESCO Capitol Complex", bn: "পাঞ্জাব ও হরিয়ানার যৌথ রাজধানী · লি কর্বুজিয়ের স্থাপত্য", hi: "पंजाब-हरियाणा की संयुक्त राजधानी · यूनेस्को कैपिटल कॉम्प्लेक्स" } }
    ],
    rivers: [
      { id: "ch-riv-sukhna", name: { en: "Sukhna Choe Stream", bn: "সুখনা চো জলধারা", hi: "सुखना चो धारा" }, info: { en: "Seasonal Shivalik stream feeding scenic Sukhna Lake", bn: "শিবালিক পাহাড় থেকে নেমে আসা সুখনা হ্রদের জলধারা", hi: "शिवालिक से आकर सुखना झील को भरने वाली धारा" }, path: [[76.82, 30.75], [76.79, 30.72]] }
    ],
    parks: [
      { id: "ch-np-sukhna", coords: [76.82, 30.74], name: { en: "Sukhna Wildlife Sanctuary", bn: "সুখনা বন্যপ্রাণী অভয়ারণ্য", hi: "सुखना वन्यजीव अभयारण्य" }, info: { en: "Adjacent to Sukhna Lake in Shivalik foothills · Sambar & Peafowl", bn: "সুখনা হ্রদ সংলগ্ন অভয়ারণ্য ও পাখিরালয়", hi: "सुखना झील के पास स्थित वन्यजीव अभयारण्य" } }
    ]
  },

  "Dadra and Nagar Haveli and Daman and Diu": {
    districts: [
      { id: "dh-dmn", coords: [72.85, 20.41], isCapital: true, name: { en: "Daman", bn: "দমন", hi: "दमन" }, info: { en: "UT Capital · Nani & Moti Daman Forts on Arabian Sea", bn: "কেন্দ্রশাসিত অঞ্চলের রাজধানী · মতি দমন দুর্গ", hi: "राजधानी · मोती दमन किला व तटीय क्षेत्र" } },
      { id: "dh-slv", coords: [73.01, 20.27], name: { en: "Silvassa", bn: "সিলভাসা", hi: "सिलवासा" }, info: { en: "Dadra & Nagar Haveli headquarters · Tribal culture & green valleys", bn: "দাদরা ও নগর হাভেলির কেন্দ্র · উপজাতীয় সংস্কৃতি", hi: "दादरा व नगर हवेली का केंद्र" } },
      { id: "dh-diu", coords: [70.97, 20.73], name: { en: "Diu Island", bn: "দিউ দ্বীপ", hi: "दीव द्वीप" }, info: { en: "Historic Diu Fort & Ghoghla Blue Flag Beach on Saurashtra coast", bn: "সৌরাষ্ট্র উপকূলে ঐতিহাসিক দিউ দুর্গ ও ঘোঘলা ব্লু ফ্ল্যাগ সৈকত", hi: "सौराष्ट्र तट पर ऐतिहासिक दीव किला व घोगला बीच" } }
    ],
    rivers: [
      { id: "dh-riv-damanganga", name: { en: "Daman Ganga River", bn: "দমন গঙ্গা নদী", hi: "दमन गंगा नदी" }, info: { en: "Flows through Silvassa & Daman into the Arabian Sea", bn: "সিলভাসা ও দমন অতিক্রম করে আরব সাগরে মেশে", hi: "सिलवासा व दमन से होकर अरब सागर में मिलती है" }, path: [[73.06, 20.23], [72.95, 20.34], [72.83, 20.41]] }
    ],
    parks: [
      { id: "dh-np-vasona", coords: [73.02, 20.22], name: { en: "Vasona Lion Safari & Satmalia", bn: "ভাসোনা সাফারি ও সাতমালিয়া", hi: "वासोना लायन सफारी व सत मालिया" }, info: { en: "Near Silvassa · Protected reserve for Asiatic Lions & Spotted Deer", bn: "সিলভাসার কাছে · এশিয়াটিক সিংহ ও চিতল হরিণ সংরক্ষণ", hi: "सिलवासा के निकट · एशियाई शेर व चीतल संरक्षण" } }
    ]
  },

  "Lakshadweep": {
    districts: [
      { id: "ld-kav", coords: [73.04, 8.27], isCapital: true, name: { en: "Kavaratti / Lakshadweep", bn: "কাবারত্তি / লাক্ষাদ্বীপ", hi: "कवरत्ती / लक्षद्वीप" }, info: { en: "UT Capital · Coral lagoon island · Solar & desalination hub", bn: "রাজধানী · প্রবাল দ্বীপ ও উপহ্রদ", hi: "राजधानी · प्रवाल लैगून द्वीप" } }
    ],
    rivers: [
      { id: "ld-riv-lagoon", name: { en: "Arabian Sea Coral Lagoons", bn: "আরব সাগরের প্রবাল উপহ্রদ", hi: "अरब सागर प्रवाल लैगून" }, info: { en: "No rivers on the 36 coral atolls; freshwater lens & turquoise lagoons", bn: "নদী নেই; ৩৬টি প্রবাল দ্বীপ ও স্বচ্ছ নীল উপহ্রদ", hi: "नदी-रहित 36 प्रवाल द्वीप व नीले लैगून" }, path: [[72.98, 8.27], [73.05, 8.28]] }
    ],
    parks: [
      { id: "ld-np-pitti", coords: [73.035, 8.27], name: { en: "Pitti Bird Sanctuary (Coral Atoll)", bn: "পিট্টি দ্বীপ পাখিরালয়", hi: "पिट्टी पक्षी अभयारण्य" }, info: { en: "Uninhabited coral islet · Crucial breeding ground for oceanic Terns", bn: "জনশূন্য প্রবাল দ্বীপ · সামুদ্রিক টার্ন পাখির প্রজনন ক্ষেত্র", hi: "समुद्री टर्न पक्षियों का प्रमुख प्रजनन स्थल" } }
    ]
  },

  "Puducherry": {
    districts: [
      { id: "py-pdy", coords: [79.81, 11.94], isCapital: true, name: { en: "Puducherry (Pondicherry)", bn: "পুদুচেরি", hi: "पुदुचेरी" }, info: { en: "UT Capital · French Quarter, Sri Aurobindo Ashram & Auroville", bn: "রাজধানী · ফরাসি স্থাপত্য ও শ্রী অরবিন্দ আশ্রম", hi: "राजधानी · फ्रेंच क्वार्टर व श्री अरबिंदो आश्रम" } },
      { id: "py-kkl", coords: [79.84, 10.93], name: { en: "Karaikal", bn: "কারাইকাল", hi: "कराईकल" }, info: { en: "Coastal enclave in Kaveri delta · NIT Puducherry", bn: "কাবেরী বদ্বীপের উপকূলীয় অঞ্চল · এনআইটি পুদুচেরি", hi: "कावेरी डेल्टा का तटीय क्षेत्र · NIT पुदुचेरी" } }
    ],
    rivers: [
      { id: "py-riv-gingee", name: { en: "Gingee (Sankarabarani) & Pennaiyar", bn: "জিঞ্জি ও পেন্নাইয়ার নদী", hi: "जिंजी व पेन्नैयार नदी" }, info: { en: "Flows across Puducherry into Bay of Bengal; Arasalar flows in Karaikal", bn: "পুদুচেরি হয়ে বঙ্গোপসাগরে মেশে", hi: "पुदुचेरी से होकर बंगाल की खाड़ी में मिलती है" }, path: [[79.72, 11.98], [79.78, 11.91], [79.83, 11.88]] }
    ],
    parks: [
      { id: "py-np-oussudu", coords: [79.776, 11.903], name: { en: "Oussudu (Ousteri) Lake Sanctuary", bn: "উস্সুদু হ্রদ পাখিরালয়", hi: "ओस्सुदु झील पक्षी अभयारण्य" }, info: { en: "Important Bird Area near Puducherry · Pelicans & Painted Storks", bn: "পুদুচেরির বিখ্যাত পাখিরালয় ও জলাভূমি", hi: "पुदुचेरी का प्रमुख प्रवासी पक्षी अभयारण्य" } }
    ]
  }
};
