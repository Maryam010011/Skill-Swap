import crypto from "node:crypto";
import { createServiceClient } from "./env";

type Level = "Beginner" | "Intermediate" | "Advanced";

interface MemberSpec {
  fullName: string;
  email: string;
  usernameBase: string;
  areaName: string;
  bio: string;
  teachSkills: string[];
  learnSkills: string[];
  isShowcase?: "teacher" | "learner";
}

const REQUIRED_SKILLS: Array<{ name: string; category: string }> = [
  { name: "Stitching", category: "Crafts" },
  { name: "Mehndi Design", category: "Design and Art" },
  { name: "Cooking", category: "Life Skills" },
  { name: "Urdu Calligraphy", category: "Design and Art" },
  { name: "Canva Design", category: "Design and Art" },
  { name: "Freelancing Basics", category: "Business" },
  { name: "Spoken English", category: "Languages" },
  { name: "Excel", category: "Business" },
  { name: "Video Editing", category: "Design and Art" },
  { name: "Web Development", category: "Programming" },
  { name: "Python", category: "Programming" },
  { name: "Graphic Design", category: "Design and Art" },
  { name: "Photography", category: "Life Skills" },
  { name: "Crochet", category: "Crafts" },
  { name: "Public Speaking", category: "Business" },
];

const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

// 60 realistic Pakistani members across 30+ Islamabad & Rawalpindi areas (~40% non-university)
const MEMBERS: MemberSpec[] = [
  {
    fullName: "Ayesha Siddiqui",
    email: "ayesha.01@example.com",
    usernameBase: "ayesha_g10",
    areaName: "G-10",
    bio: "Self-taught Canva designer and freelancer from G-10. Couldn't afford a design degree, so I learned online and now help beginners build portfolios.",
    teachSkills: ["Canva Design", "Graphic Design", "Freelancing Basics"],
    learnSkills: ["Spoken English", "Web Development"],
    isShowcase: "teacher",
  },
  {
    fullName: "Hamza Tariq",
    email: "hamza.02@example.com",
    usernameBase: "hamza_f8",
    areaName: "F-8",
    bio: "Intermediate ICS student in F-8. Want to improve my Spoken English and Python basics so I can start freelance work soon.",
    teachSkills: ["Excel"],
    learnSkills: ["Python", "Spoken English", "Canva Design"],
    isShowcase: "learner",
  },
  {
    fullName: "Fatima Noor",
    email: "fatima.03@example.com",
    usernameBase: "fatima_i8",
    areaName: "I-8",
    bio: "Homemaker in I-8 with 8 years of stitching and tailoring experience. Happy to teach kameez cutting and basic silai.",
    teachSkills: ["Stitching", "Crochet"],
    learnSkills: ["Canva Design", "Freelancing Basics"],
  },
  {
    fullName: "Bilal Ahmed",
    email: "bilal.04@example.com",
    usernameBase: "bilal_h12",
    areaName: "H-12",
    bio: "CS undergrad at NUST H-12. Love teaching Python and Web Development to complete beginners.",
    teachSkills: ["Python", "Web Development"],
    learnSkills: ["Public Speaking", "Photography"],
  },
  {
    fullName: "Zainab Malik",
    email: "zainab.05@example.com",
    usernameBase: "zainab_e11",
    areaName: "E-11",
    bio: "Recent BBA graduate living in E-11. Looking to swap Excel and resume tips for Urdu Calligraphy and Mehndi.",
    teachSkills: ["Excel", "Public Speaking"],
    learnSkills: ["Urdu Calligraphy", "Mehndi Design"],
  },
  {
    fullName: "Usman Farooq",
    email: "usman.06@example.com",
    usernameBase: "usman_g13",
    areaName: "G-13",
    bio: "Working at a small shop in G-13 while learning video editing at night. Seeking Spoken English practice.",
    teachSkills: ["Video Editing", "Photography"],
    learnSkills: ["Spoken English", "Freelancing Basics"],
  },
  {
    fullName: "Hira Iqbal",
    email: "hira.07@example.com",
    usernameBase: "hira_bahria",
    areaName: "Bahria Town",
    bio: "Self-taught mehndi artist and crochet maker in Bahria Town. Would love to learn Canva to post better reels.",
    teachSkills: ["Mehndi Design", "Crochet"],
    learnSkills: ["Canva Design", "Photography"],
  },
  {
    fullName: "Saad Mahmood",
    email: "saad.08@example.com",
    usernameBase: "saad_dha",
    areaName: "DHA",
    bio: "Software engineer in DHA. Happy to mentor students in Python and Web Development on weekends.",
    teachSkills: ["Web Development", "Python"],
    learnSkills: ["Cooking", "Urdu Calligraphy"],
  },
  {
    fullName: "Maham Raza",
    email: "maham.09@example.com",
    usernameBase: "maham_gulberg",
    areaName: "Gulberg Greens",
    bio: "Home baker and cook in Gulberg Greens. I enjoy teaching simple Pakistani everyday dishes and meal prep.",
    teachSkills: ["Cooking"],
    learnSkills: ["Video Editing", "Graphic Design"],
  },
  {
    fullName: "Ali Hassan",
    email: "ali.10@example.com",
    usernameBase: "ali_tarnol",
    areaName: "Tarnol",
    bio: "Intermediate student from Tarnol. Couldn't join university yet, so I'm learning freelancing and Excel skills here.",
    teachSkills: ["Spoken English", "Excel"],
    learnSkills: ["Web Development", "Freelancing Basics"],
  },
  {
    fullName: "Sana Javed",
    email: "sana.11@example.com",
    usernameBase: "sana_golra",
    areaName: "Golra Sharif",
    bio: "Calligraphy enthusiast from Golra Sharif. Love teaching Nastaliq basics and learning digital design.",
    teachSkills: ["Urdu Calligraphy", "Mehndi Design"],
    learnSkills: ["Graphic Design", "Canva Design"],
  },
  {
    fullName: "Daniyal Khan",
    email: "daniyal.12@example.com",
    usernameBase: "daniyal_kahu",
    areaName: "Bhara Kahu",
    bio: "Mobile photographer and nature lover in Bhara Kahu. Teaching basic framing and editing, learning Python.",
    teachSkills: ["Photography", "Video Editing"],
    learnSkills: ["Python", "Spoken English"],
  },
  {
    fullName: "Nadia Qureshi",
    email: "nadia.13@example.com",
    usernameBase: "nadia_pwd",
    areaName: "PWD",
    bio: "English literature graduate in PWD. I help students speak English with confidence without fear of mistakes.",
    teachSkills: ["Spoken English", "Public Speaking"],
    learnSkills: ["Cooking", "Crochet"],
  },
  {
    fullName: "Omar Sheikh",
    email: "omar.14@example.com",
    usernameBase: "omar_soan",
    areaName: "Soan Garden",
    bio: "Freelance WordPress and frontend developer in Soan Garden. Started without a degree, now earning full-time.",
    teachSkills: ["Web Development", "Freelancing Basics"],
    learnSkills: ["Video Editing", "Excel"],
  },
  {
    fullName: "Mariam Aslam",
    email: "mariam.15@example.com",
    usernameBase: "mariam_shahzad",
    areaName: "Chak Shahzad",
    bio: "Homemaker in Chak Shahzad who loves stitching kids' clothes and handmade crochet gifts.",
    teachSkills: ["Stitching", "Crochet"],
    learnSkills: ["Spoken English", "Cooking"],
  },
  {
    fullName: "Talha Yousaf",
    email: "talha.16@example.com",
    usernameBase: "talha_koral",
    areaName: "Koral",
    bio: "Data entry operator in Koral. Want to move from basic Excel into Python and freelance work.",
    teachSkills: ["Excel"],
    learnSkills: ["Python", "Freelancing Basics"],
  },
  {
    fullName: "Amina Nawaz",
    email: "amina.17@example.com",
    usernameBase: "amina_humak",
    areaName: "Humak",
    bio: "FSc student in Humak. Good at Canva posters and Urdu calligraphy; want to improve Spoken English.",
    teachSkills: ["Canva Design", "Urdu Calligraphy"],
    learnSkills: ["Spoken English", "Public Speaking"],
  },
  {
    fullName: "Zeeshan Butt",
    email: "zeeshan.18@example.com",
    usernameBase: "zeeshan_alipur",
    areaName: "Alipur Farash",
    bio: "Self-taught video editor from Alipur Farash. Editing YouTube shorts for local clients and eager to learn graphic design.",
    teachSkills: ["Video Editing"],
    learnSkills: ["Graphic Design", "Freelancing Basics"],
  },
  {
    fullName: "Khadija Akram",
    email: "khadija.19@example.com",
    usernameBase: "khadija_f6",
    areaName: "F-6",
    bio: "Architecture student in F-6. Enjoy sketching, photography, and helping others with presentation skills.",
    teachSkills: ["Photography", "Public Speaking"],
    learnSkills: ["Urdu Calligraphy", "Stitching"],
  },
  {
    fullName: "Faisal Mehmood",
    email: "faisal.20@example.com",
    usernameBase: "faisal_f7",
    areaName: "F-7",
    bio: "Accounts assistant in F-7. Excel formulas and pivot tables are my daily kaam; looking to learn cooking.",
    teachSkills: ["Excel", "Freelancing Basics"],
    learnSkills: ["Cooking", "Photography"],
  },
  {
    fullName: "Rabia Bashir",
    email: "rabia.21@example.com",
    usernameBase: "rabia_f10",
    areaName: "F-10",
    bio: "University student in F-10. Teach Python basics and want to learn mehndi design before Eid!",
    teachSkills: ["Python"],
    learnSkills: ["Mehndi Design", "Stitching"],
  },
  {
    fullName: "Kamran Ilyas",
    email: "kamran.22@example.com",
    usernameBase: "kamran_f11",
    areaName: "F-11",
    bio: "Recent graduate in F-11 building small web apps. Happy to swap Web Development for Spoken English.",
    teachSkills: ["Web Development", "Graphic Design"],
    learnSkills: ["Spoken English", "Public Speaking"],
  },
  {
    fullName: "Sadia Waqar",
    email: "sadia.23@example.com",
    usernameBase: "sadia_g6",
    areaName: "G-6",
    bio: "Library assistant in G-6. Passionate about Urdu Calligraphy and beginner Crochet.",
    teachSkills: ["Urdu Calligraphy", "Crochet"],
    learnSkills: ["Canva Design", "Excel"],
  },
  {
    fullName: "Hassan Raza",
    email: "hassan.24@example.com",
    usernameBase: "hassan_g7",
    areaName: "G-7",
    bio: "Working youth in G-7. I make tasty biryani and karahi; want to learn basic Excel for office work.",
    teachSkills: ["Cooking"],
    learnSkills: ["Excel", "Spoken English"],
  },
  {
    fullName: "Laiba Anwar",
    email: "laiba.25@example.com",
    usernameBase: "laiba_g8",
    areaName: "G-8",
    bio: "Medical student in G-8. Looking for a creative break—learning crochet and photography.",
    teachSkills: ["Spoken English", "Public Speaking"],
    learnSkills: ["Crochet", "Photography"],
  },
  {
    fullName: "Salman Haider",
    email: "salman.26@example.com",
    usernameBase: "salman_g9",
    areaName: "G-9",
    bio: "Graphic designer in G-9 Karachi Company area. Learned on my own without uni, happy to teach Canva & Photoshop.",
    teachSkills: ["Graphic Design", "Canva Design"],
    learnSkills: ["Video Editing", "Web Development"],
  },
  {
    fullName: "Nimra Khalid",
    email: "nimra.27@example.com",
    usernameBase: "nimra_g11",
    areaName: "G-11",
    bio: "Tailoring and embroidery hobbyist in G-11. Looking to learn Freelancing Basics to sell crafts online.",
    teachSkills: ["Stitching", "Mehndi Design"],
    learnSkills: ["Freelancing Basics", "Canva Design"],
  },
  {
    fullName: "Waqas Munir",
    email: "waqas.28@example.com",
    usernameBase: "waqas_i9",
    areaName: "I-9",
    bio: "Technician in I-9 Industrial Area. Self-taught in Python automation, want to improve English speaking.",
    teachSkills: ["Python", "Excel"],
    learnSkills: ["Spoken English", "Public Speaking"],
  },
  {
    fullName: "Mahnoor Zahid",
    email: "mahnoor.29@example.com",
    usernameBase: "mahnoor_i10",
    areaName: "I-10",
    bio: "Intermediate Arts student in I-10. Teaching mehndi and basic stitching while learning Canva.",
    teachSkills: ["Mehndi Design", "Stitching"],
    learnSkills: ["Canva Design", "Graphic Design"],
  },
  {
    fullName: "Arslan Jamil",
    email: "arslan.30@example.com",
    usernameBase: "arslan_saddar",
    areaName: "Rawalpindi (Saddar)",
    bio: "Commuting from Saddar Rawalpindi. Freelance video editor looking to learn Web Development.",
    teachSkills: ["Video Editing", "Freelancing Basics"],
    learnSkills: ["Web Development", "Python"],
  },
  {
    fullName: "Iqra Shahzad",
    email: "iqra.31@example.com",
    usernameBase: "iqra_satellite",
    areaName: "Rawalpindi (Satellite Town)",
    bio: "School teacher in Satellite Town. Love helping adults and students with Spoken English.",
    teachSkills: ["Spoken English", "Public Speaking"],
    learnSkills: ["Excel", "Canva Design"],
  },
  {
    fullName: "Farhan Aziz",
    email: "farhan.32@example.com",
    usernameBase: "farhan_chaklala",
    areaName: "Rawalpindi (Chaklala)",
    bio: "Recent grad in Chaklala. Teaching photography basics and learning freelance client communication.",
    teachSkills: ["Photography"],
    learnSkills: ["Freelancing Basics", "Video Editing"],
  },
  {
    fullName: "Areeba Sohail",
    email: "areeba.33@example.com",
    usernameBase: "areeba_d12",
    areaName: "D-12",
    bio: "Living near Margalla hills in D-12. Enjoy cooking healthy meals and learning Python.",
    teachSkills: ["Cooking", "Canva Design"],
    learnSkills: ["Python", "Photography"],
  },
  {
    fullName: "Taimoor Baig",
    email: "taimoor.34@example.com",
    usernameBase: "taimoor_h8",
    areaName: "H-8",
    bio: "Commerce student in H-8. Strong in Excel and presentations; want to learn Graphic Design.",
    teachSkills: ["Excel", "Public Speaking"],
    learnSkills: ["Graphic Design", "Video Editing"],
  },
  {
    fullName: "bushra_k",
    email: "bushra.35@example.com",
    usernameBase: "bushra_h11",
    areaName: "H-11",
    bio: "University student in H-11. Teaching Urdu Calligraphy and learning Web Development.",
    teachSkills: ["Urdu Calligraphy"],
    learnSkills: ["Web Development", "Freelancing Basics"],
  },
  {
    fullName: "Shahzaib Latif",
    email: "shahzaib.36@example.com",
    usernameBase: "shahzaib_g14",
    areaName: "G-14",
    bio: "Frontend freelancer in G-14. Couldn't finish uni due to family responsibilities; now teaching HTML/CSS/JS.",
    teachSkills: ["Web Development", "Freelancing Basics"],
    learnSkills: ["Spoken English", "Cooking"],
  },
  {
    fullName: "Mehwish Arif",
    email: "mehwish.37@example.com",
    usernameBase: "mehwish_e7",
    areaName: "E-7",
    bio: "Design graduate in E-7. Happy to mentor beginners in Graphic Design and Photography.",
    teachSkills: ["Graphic Design", "Photography"],
    learnSkills: ["Urdu Calligraphy", "Crochet"],
  },
  {
    fullName: "Imran Ashraf",
    email: "imran.38@example.com",
    usernameBase: "imran_i14",
    areaName: "I-14",
    bio: "Part-time tutor in I-14. Teaching Spoken English and Excel, eager to learn Video Editing.",
    teachSkills: ["Spoken English", "Excel"],
    learnSkills: ["Video Editing", "Python"],
  },
  {
    fullName: "Zoya Tanveer",
    email: "zoya.39@example.com",
    usernameBase: "zoya_margalla",
    areaName: "Margalla Town",
    bio: "Homemaker in Margalla Town. Love baking, home cooking, and stitching.",
    teachSkills: ["Cooking", "Stitching"],
    learnSkills: ["Canva Design", "Spoken English"],
  },
  {
    fullName: "Noman Rasheed",
    email: "noman.40@example.com",
    usernameBase: "noman_ghauri",
    areaName: "Ghauri Town",
    bio: "Self-taught Python developer in Ghauri Town. Want to learn Public Speaking for interviews.",
    teachSkills: ["Python", "Web Development"],
    learnSkills: ["Public Speaking", "Excel"],
  },
  {
    fullName: "Sidra Saleem",
    email: "sidra.41@example.com",
    usernameBase: "sidra_jinnah",
    areaName: "Jinnah Garden",
    bio: "Intermediate student in Jinnah Garden. Teaching crochet coasters and bags, learning English.",
    teachSkills: ["Crochet", "Mehndi Design"],
    learnSkills: ["Spoken English", "Freelancing Basics"],
  },
  {
    fullName: "Rizwan Malik",
    email: "rizwan.42@example.com",
    usernameBase: "rizwan_naval",
    areaName: "Naval Anchorage",
    bio: "Recent engineering grad in Naval Anchorage. Teaching Excel and Python basics.",
    teachSkills: ["Python", "Excel"],
    learnSkills: ["Cooking", "Photography"],
  },
  {
    fullName: "Kiran Afzal",
    email: "kiran.43@example.com",
    usernameBase: "kiran_parkrd",
    areaName: "Park Road",
    bio: "Student near Park Road. Good at Canva and social media visuals; want to learn Stitching.",
    teachSkills: ["Canva Design"],
    learnSkills: ["Stitching", "Crochet"],
  },
  {
    fullName: "Adnan Butt",
    email: "adnan.44@example.com",
    usernameBase: "adnan_tarlai",
    areaName: "Tarlai",
    bio: "Shopkeeper's son in Tarlai learning digital skills. Can teach basic photography and video cuts.",
    teachSkills: ["Photography", "Video Editing"],
    learnSkills: ["Freelancing Basics", "Spoken English"],
  },
  {
    fullName: "Sumbul Nadeem",
    email: "sumbul.45@example.com",
    usernameBase: "sumbul_g10",
    areaName: "G-10",
    bio: "Working as an HR coordinator in G-10. Happy to help with Public Speaking and interview confidence.",
    teachSkills: ["Public Speaking", "Spoken English"],
    learnSkills: ["Excel", "Cooking"],
  },
  {
    fullName: "Haris Mansoor",
    email: "haris.46@example.com",
    usernameBase: "haris_f8",
    areaName: "F-8",
    bio: "Freelance graphic designer in F-8. Learned everything on YouTube; now giving back to beginners.",
    teachSkills: ["Graphic Design", "Canva Design"],
    learnSkills: ["Web Development", "Public Speaking"],
  },
  {
    fullName: "Eshaal Tariq",
    email: "eshaal.47@example.com",
    usernameBase: "eshaal_bahria",
    areaName: "Bahria Town",
    bio: "University student in Bahria Town. Love Urdu Calligraphy and teaching beginners.",
    teachSkills: ["Urdu Calligraphy"],
    learnSkills: ["Python", "Canva Design"],
  },
  {
    fullName: "Kashif Mehmood",
    email: "kashif.48@example.com",
    usernameBase: "kashif_dha",
    areaName: "DHA",
    bio: "Data analyst in DHA. Teaching practical Excel dashboards and Python.",
    teachSkills: ["Excel", "Python"],
    learnSkills: ["Photography", "Cooking"],
  },
  {
    fullName: "Tooba Irfan",
    email: "tooba.49@example.com",
    usernameBase: "tooba_i8",
    areaName: "I-8",
    bio: "Homemaker in I-8. Teaching traditional Pakistani cooking and simple stitching alterations.",
    teachSkills: ["Cooking", "Stitching"],
    learnSkills: ["Spoken English", "Canva Design"],
  },
  {
    fullName: "Junaid Akhtar",
    email: "junaid.50@example.com",
    usernameBase: "junaid_h12",
    areaName: "H-12",
    bio: "Hostel student in H-12. Want to learn quick cooking recipes and freelancing.",
    teachSkills: ["Web Development"],
    learnSkills: ["Cooking", "Freelancing Basics"],
  },
  {
    fullName: "Samina Parveen",
    email: "samina.51@example.com",
    usernameBase: "samina_g6",
    areaName: "G-6",
    bio: "Retired school teacher in G-6. Love teaching Spoken English and Urdu Calligraphy.",
    teachSkills: ["Spoken English", "Urdu Calligraphy"],
    learnSkills: ["Crochet", "Photography"],
  },
  {
    fullName: "Fahad Qasim",
    email: "fahad.52@example.com",
    usernameBase: "fahad_e11",
    areaName: "E-11",
    bio: "Freelancer in E-11 helping beginners set up Upwork/Fiverr profiles ethically.",
    teachSkills: ["Freelancing Basics", "Video Editing"],
    learnSkills: ["Public Speaking", "Excel"],
  },
  {
    fullName: "Amna Habib",
    email: "amna.53@example.com",
    usernameBase: "amna_f10",
    areaName: "F-10",
    bio: "College student in F-10. Love doing bridal and Eid mehndi designs; want to learn Python.",
    teachSkills: ["Mehndi Design"],
    learnSkills: ["Python", "Graphic Design"],
  },
  {
    fullName: "Mubashir Ali",
    email: "mubashir.54@example.com",
    usernameBase: "mubashir_g13",
    areaName: "G-13",
    bio: "Delivery rider by day in G-13, learning coding and English in the evening. Can teach mobile photography.",
    teachSkills: ["Photography"],
    learnSkills: ["Web Development", "Spoken English"],
  },
  {
    fullName: "Yusra Rehman",
    email: "yusra.55@example.com",
    usernameBase: "yusra_soan",
    areaName: "Soan Garden",
    bio: "Recent graduate in Soan Garden. Teaching Canva and Excel while preparing for jobs.",
    teachSkills: ["Canva Design", "Excel"],
    learnSkills: ["Public Speaking", "Spoken English"],
  },
  {
    fullName: "Awais Raza",
    email: "awais.56@example.com",
    usernameBase: "awais_koral",
    areaName: "Koral",
    bio: "Self-taught video editor in Koral. Want to learn Graphic Design and Freelancing Basics.",
    teachSkills: ["Video Editing"],
    learnSkills: ["Graphic Design", "Freelancing Basics"],
  },
  {
    fullName: "Hafsa Saleem",
    email: "hafsa.57@example.com",
    usernameBase: "hafsa_pwd",
    areaName: "PWD",
    bio: "Crochet & craft maker in PWD. Happy to teach handmade patterns to beginners.",
    teachSkills: ["Crochet", "Stitching"],
    learnSkills: ["Photography", "Canva Design"],
  },
  {
    fullName: "Zubair Khalid",
    email: "zubair.58@example.com",
    usernameBase: "zubair_g9",
    areaName: "G-9",
    bio: "Junior developer in G-9. Teaching Web Development basics and learning Cooking.",
    teachSkills: ["Web Development", "Python"],
    learnSkills: ["Cooking", "Public Speaking"],
  },
  {
    fullName: "Fariha Zafar",
    email: "fariha.59@example.com",
    usernameBase: "fariha_f11",
    areaName: "F-11",
    bio: "BBA student in F-11. Good at Public Speaking and Canva; want to learn Mehndi Design.",
    teachSkills: ["Public Speaking", "Canva Design"],
    learnSkills: ["Mehndi Design", "Urdu Calligraphy"],
  },
  {
    fullName: "Rameez Raja",
    email: "rameez.60@example.com",
    usernameBase: "rameez_saddar",
    areaName: "Rawalpindi (Saddar)",
    bio: "Working at a print shop in Saddar. Know Graphic Design & Canva well; want to learn Freelancing Basics.",
    teachSkills: ["Graphic Design", "Canva Design"],
    learnSkills: ["Freelancing Basics", "Spoken English"],
  },
];

// Fix Bushra's full name cleanly
MEMBERS[34].fullName = "Bushra Khalid";

const OFFERING_TEMPLATES: Record<string, Array<{ title: string; desc: string; duration: 30 | 60 | 90 }>> = {
  Stitching: [
    {
      title: "Beginner Kameez Cutting & Simple Stitching",
      desc: "Step-by-step measurements, fabric cutting, and neat straight-stitch techniques for beginners. Bring any spare cloth or notebook.",
      duration: 60,
    },
    {
      title: "Quick Trouser Alterations & Hemming",
      desc: "Learn how to adjust trouser length, fix loose seams, and hem neatly by hand or machine.",
      duration: 30,
    },
  ],
  "Mehndi Design": [
    {
      title: "Easy Floral & Eid Mehndi Patterns",
      desc: "Practice holding the cone properly, clean lines, paisleys, and simple floral motifs on paper first.",
      duration: 60,
    },
  ],
  Cooking: [
    {
      title: "Everyday Pakistani Daal, Sabzi & Roti Basics",
      desc: "Practical home cooking for students and beginners—spice balance, bhunai, and quick 30-minute meals.",
      duration: 60,
    },
    {
      title: "Quick Hostel-Friendly Biryani & Pulao",
      desc: "Learn how to cook fluffy rice and simple chicken pulao with minimal utensils.",
      duration: 60,
    },
  ],
  "Urdu Calligraphy": [
    {
      title: "Intro to Urdu Nastaliq & Qalam Strokes",
      desc: "Learn basic pen angle, nuqta proportions, and writing your name beautifully in Urdu calligraphy.",
      duration: 60,
    },
  ],
  "Canva Design": [
    {
      title: "Canva for Posters, CVs & Social Media",
      desc: "Design clean Instagram posts, event flyers, and a neat CV from scratch using free Canva tools.",
      duration: 60,
    },
    {
      title: "Brand Kit & Carousel Design in Canva",
      desc: "Practical tips on fonts, spacing, and colour balance so your designs look professional.",
      duration: 30,
    },
  ],
  "Freelancing Basics": [
    {
      title: "Getting Started as a Freelancer in Pakistan",
      desc: "How to pick a skill, build 2-3 sample projects, write honest proposals, and avoid common beginner scams.",
      duration: 60,
    },
  ],
  "Spoken English": [
    {
      title: "Friendly Spoken English Conversation Practice",
      desc: "No judgment, no grammar stress—just 1-on-1 everyday speaking practice to build confidence for interviews and clients.",
      duration: 30,
    },
    {
      title: "Interview & Client Call English Prep",
      desc: "Practice introducing yourself clearly and answering common questions naturally.",
      duration: 60,
    },
  ],
  Excel: [
    {
      title: "Practical Excel: Formulas, Tables & Shortcuts",
      desc: "Master SUM, IF, VLOOKUP/XLOOKUP, and clean formatting for office and freelance work.",
      duration: 60,
    },
  ],
  "Video Editing": [
    {
      title: "Reels & YouTube Editing Basics (CapCut / Premiere)",
      desc: "Learn clean cuts, pacing, Urdu/English captions, and audio leveling for short-form videos.",
      duration: 60,
    },
  ],
  "Web Development": [
    {
      title: "Build Your First Webpage with HTML & CSS",
      desc: "Start from zero and build a clean personal page together, step by step.",
      duration: 60,
    },
    {
      title: "JavaScript & React Fundamentals Q&A",
      desc: "Bring your code or questions—we will debug and walk through concepts together.",
      duration: 90,
    },
  ],
  Python: [
    {
      title: "Python for Absolute Beginners",
      desc: "Variables, loops, lists, and functions explained in simple language with small exercises.",
      duration: 60,
    },
  ],
  "Graphic Design": [
    {
      title: "Graphic Design Fundamentals: Layout & Typography",
      desc: "Understand hierarchy, alignment, and contrast so your posters and logos look balanced.",
      duration: 60,
    },
  ],
  Photography: [
    {
      title: "Mobile Photography: Light, Framing & Editing",
      desc: "Take sharper portraits and street photos using just your phone camera and free editing apps.",
      duration: 60,
    },
  ],
  Crochet: [
    {
      title: "Crochet Basics: Chain, Single Stitch & Coasters",
      desc: "Learn how to hold the hook and yarn, make foundation chains, and finish your first coaster.",
      duration: 60,
    },
  ],
  "Public Speaking": [
    {
      title: "Overcoming Stage Fear & Structuring a Talk",
      desc: "Practice speaking clearly for 3–5 minutes with gentle, constructive feedback.",
      duration: 30,
    },
  ],
};

const CHAT_SCRIPT_SETS: string[][] = [
  [
    "Assalam o alaikum! Looking forward to our session.",
    "Wa alaikum assalam! Ji bilkul, I am ready. Do you have a notebook or laptop ready?",
    "Yes laptop is ready. Thora sa nervous hoon kyunki bilkul basic se start karna hai.",
    "No worries at all! Sab zero se hi start karte hain. Let's join the room link.",
    "Awesome, joining now!",
  ],
  [
    "Salam! Is our time still good for today?",
    "Wsalam, yes bilkul! 10 mins mein milte hain.",
    "Perfect, maine apni sample file bhi ready rakh li hai.",
    "Great, that will help a lot. See you in the call!",
  ],
  [
    "Hi! Excited to learn from you today.",
    "Assalam o alaikum! Welcome, let's keep it super practical.",
    "Sure! Mujhe bas basic concepts clear karne hain aaj.",
    "Done, we'll cover 2 small exercises and then Q&A.",
    "Bohat shukriya! Joining the Jitsi link now.",
    "See you there!",
  ],
  [
    "Assalam o alaikum, I'm online whenever you're ready.",
    "Wsalam! Just grabbing a glass of water, 2 mins.",
    "No rush, take your time.",
    "Okay I'm in! Thank you for the session, it was really helpful.",
    "You did great! Keep practicing and let me know if you get stuck.",
  ],
];

const TEACHER_COMMENTS = [
  "Very attentive learner and asked thoughtful questions. Pleasure teaching!",
  "Came prepared and picked up the basics quickly. Bohat acha session tha.",
  "Polite, punctual, and eager to practice. Recommended!",
  "Great energy throughout the session, keep practicing!",
  "Good effort and clear communication from start to finish.",
  "Joined on time, slight mic issue initially but overall very good session.",
];

const LEARNER_COMMENTS = [
  "Explained everything so patiently and in simple words. Bohot shukriya!",
  "Super practical session! I finally understood what I was stuck on for weeks.",
  "Very friendly and encouraging teacher, never made me feel hesitant to ask.",
  "Clear step-by-step guidance. Definitely booking another session soon!",
  "Good session overall, learned useful shortcuts I can use right away.",
  "Helpful and punctual. Covered all my questions in one hour.",
];

function daysAgo(days: number, extraHours = 0): string {
  const ms = Date.now() - days * 24 * 60 * 60 * 1000 + extraHours * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

function daysFromNow(days: number): string {
  const ms = Date.now() + days * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

async function main() {
  const supabase = createServiceClient();

  // 1. Ensure required skills exist
  const { data: existingSkills, error: skillsErr } = await supabase
    .from("skills")
    .select("id, name, category");
  if (skillsErr || !existingSkills) {
    throw new Error(`Failed to fetch skills: ${skillsErr?.message}`);
  }

  const skillByName = new Map<string, string>();
  for (const s of existingSkills) {
    skillByName.set((s.name as string).toLowerCase(), s.id as string);
  }

  const missingSkills = REQUIRED_SKILLS.filter(
    (req) => !skillByName.has(req.name.toLowerCase())
  );
  if (missingSkills.length > 0) {
    const { data: insertedSkills, error: insSkillErr } = await supabase
      .from("skills")
      .insert(missingSkills)
      .select("id, name");
    if (insSkillErr) {
      throw new Error(`Failed to insert missing skills: ${insSkillErr.message}`);
    }
    for (const s of insertedSkills ?? []) {
      skillByName.set((s.name as string).toLowerCase(), s.id as string);
    }
  }

  // 2. Load areas
  const { data: areas, error: areasErr } = await supabase
    .from("areas")
    .select("id, name, zone");
  if (areasErr || !areas || areas.length === 0) {
    throw new Error(
      `Failed to load areas (did you run 007_areas.sql?): ${areasErr?.message ?? "empty"}`
    );
  }
  const areaByName = new Map(
    areas.map((a) => [(a.name as string).toLowerCase(), a.id as string])
  );

  // 3. Load welcome_bonus setting
  const { data: welcomeSetting } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "welcome_bonus")
    .maybeSingle();
  const welcomeBonus = Number(welcomeSetting?.value ?? 2);

  // 4. List existing auth users
  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) {
    throw new Error(`Failed to list auth users: ${listErr.message}`);
  }
  const existingByEmail = new Map(
    userList.users
      .filter((u) => u.email)
      .map((u) => [u.email!.toLowerCase(), u.id])
  );

  // 5. Create 60 members (skip existing emails)
  let createdMembersCount = 0;
  const memberIds: string[] = [];
  const showcaseCredentials: Array<{ role: string; email: string; password: string }> = [];
  const usedAreaIds = new Set<string>();

  for (let idx = 0; idx < MEMBERS.length; idx++) {
    const spec = MEMBERS[idx];
    const areaId = areaByName.get(spec.areaName.toLowerCase()) ?? null;
    if (areaId) usedAreaIds.add(areaId);

    const existingId = existingByEmail.get(spec.email.toLowerCase());
    let userId: string;

    if (existingId) {
      userId = existingId;
    } else {
      const password = crypto.randomBytes(14).toString("base64url");
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: spec.email,
          password,
          email_confirm: true,
          user_metadata: { full_name: spec.fullName },
        });
      if (createErr || !created.user) {
        throw new Error(`Failed to create ${spec.email}: ${createErr?.message}`);
      }
      userId = created.user.id;
      createdMembersCount++;

      if (spec.isShowcase) {
        showcaseCredentials.push({
          role: spec.isShowcase,
          email: spec.email,
          password,
        });
      }

      // Ensure unique username
      const cleanUsername = spec.usernameBase
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 24);

      const { error: profErr } = await supabase
        .from("profiles")
        .update({
          username: cleanUsername,
          full_name: spec.fullName,
          bio: spec.bio,
          area_id: areaId,
          is_demo: true,
          onboarded: true,
        })
        .eq("id", userId);
      if (profErr) {
        // Fallback suffix if username collided
        const fallback = `${cleanUsername.slice(0, 18)}_${idx + 1}`;
        const { error: retryErr } = await supabase
          .from("profiles")
          .update({
            username: fallback,
            full_name: spec.fullName,
            bio: spec.bio,
            area_id: areaId,
            is_demo: true,
            onboarded: true,
          })
          .eq("id", userId);
        if (retryErr) {
          throw new Error(`Failed to update profile ${spec.email}: ${retryErr.message}`);
        }
      }

      // Add teach & learn skills
      const userSkillRows: Array<{
        user_id: string;
        skill_id: string;
        kind: "teach" | "learn";
        level: Level;
      }> = [];

      for (let i = 0; i < spec.teachSkills.length; i++) {
        const sid = skillByName.get(spec.teachSkills[i].toLowerCase());
        if (sid) {
          userSkillRows.push({
            user_id: userId,
            skill_id: sid,
            kind: "teach",
            level: LEVELS[(idx + i) % LEVELS.length],
          });
        }
      }
      for (let i = 0; i < spec.learnSkills.length; i++) {
        const sid = skillByName.get(spec.learnSkills[i].toLowerCase());
        if (sid && !spec.teachSkills.includes(spec.learnSkills[i])) {
          userSkillRows.push({
            user_id: userId,
            skill_id: sid,
            kind: "learn",
            level: LEVELS[(idx + i + 1) % LEVELS.length],
          });
        }
      }

      if (userSkillRows.length > 0) {
        const { error: usErr } = await supabase
          .from("user_skills")
          .upsert(userSkillRows, { onConflict: "user_id,skill_id,kind" });
        if (usErr) {
          throw new Error(`Failed to insert user_skills for ${spec.email}: ${usErr.message}`);
        }
      }

      // Create 1 or 2 offerings for this teacher
      const maxOfferings = idx % 3 === 0 ? 2 : 1;
      let createdForUser = 0;
      for (const teachName of spec.teachSkills) {
        if (createdForUser >= maxOfferings) break;
        const sid = skillByName.get(teachName.toLowerCase());
        const templates = OFFERING_TEMPLATES[teachName];
        if (!sid || !templates || templates.length === 0) continue;
        const tpl = templates[idx % templates.length];

        const { error: offErr } = await supabase.from("offerings").insert({
          teacher_id: userId,
          skill_id: sid,
          title: tpl.title,
          description: tpl.desc,
          duration_minutes: tpl.duration,
          status: "active",
          created_at: daysAgo(29 - (idx % 10)),
        });
        if (offErr) {
          throw new Error(`Failed to insert offering for ${spec.email}: ${offErr.message}`);
        }
        createdForUser++;
      }
    }

    memberIds.push(userId);
  }

  // 6. Load all active offerings by these 60 demo members
  const { data: allOfferings, error: offLoadErr } = await supabase
    .from("offerings")
    .select("id, teacher_id, title")
    .in("teacher_id", memberIds)
    .eq("status", "active");
  if (offLoadErr || !allOfferings) {
    throw new Error(`Failed to load demo offerings: ${offLoadErr?.message}`);
  }

  // Check if demo bookings already exist so re-running is safe
  const { count: existingBookingsCount } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .in("teacher_id", memberIds);

  let createdBookings = 0;
  let createdMessages = 0;
  let createdReviews = 0;

  if ((existingBookingsCount ?? 0) >= 40) {
    console.log(
      `Skipping activity seed: ${existingBookingsCount} demo bookings already exist.`
    );
  } else {
    // Track balances to guarantee no balance ever goes negative
    const balances = new Map<string, number>();
    for (const id of memberIds) {
      const { data: ledgerRows } = await supabase
        .from("credit_ledger")
        .select("amount")
        .eq("user_id", id);
      const sum = (ledgerRows ?? []).reduce(
        (acc, r) => acc + Number(r.amount ?? 0),
        0
      );
      balances.set(id, sum || welcomeBonus);
    }

    const bookingStatuses: Array<
      "completed" | "accepted" | "requested" | "cancelled" | "declined"
    > = [
      ...Array(25).fill("completed"),
      ...Array(6).fill("accepted"),
      ...Array(6).fill("requested"),
      ...Array(2).fill("cancelled"),
      ...Array(1).fill("declined"),
    ];

    for (let bIdx = 0; bIdx < bookingStatuses.length; bIdx++) {
      const status = bookingStatuses[bIdx];
      const offering = allOfferings[bIdx % allOfferings.length];
      const teacherId = offering.teacher_id as string;

      // Pick a learner != teacher with balance >= 1
      let learnerId: string | null = null;
      for (let offset = 1; offset < memberIds.length; offset++) {
        const candidate = memberIds[(bIdx * 7 + offset) % memberIds.length];
        if (candidate !== teacherId && (balances.get(candidate) ?? 0) >= 1) {
          learnerId = candidate;
          break;
        }
      }
      if (!learnerId) {
        throw new Error(`No eligible learner with >= 1 credit for booking #${bIdx}`);
      }

      const ageDays = Math.max(1, 27 - Math.floor((bIdx / 40) * 26));
      const createdAt = daysAgo(ageDays);
      const scheduledAt =
        status === "completed" || status === "declined" || status === "cancelled"
          ? daysAgo(Math.max(0, ageDays - 1), 2)
          : daysFromNow((bIdx % 5) + 1);
      const completedAt =
        status === "completed" ? daysAgo(Math.max(0, ageDays - 1), 3) : null;
      const meetingRoom =
        status === "completed" || status === "accepted"
          ? `skillswap-demo-${crypto.randomBytes(5).toString("hex")}`
          : null;

      const { data: booking, error: bookErr } = await supabase
        .from("bookings")
        .insert({
          offering_id: offering.id,
          teacher_id: teacherId,
          learner_id: learnerId,
          status,
          scheduled_at: scheduledAt,
          meeting_room: meetingRoom,
          credits: 1,
          teacher_confirmed: status === "completed",
          learner_confirmed: status === "completed",
          created_at: createdAt,
          completed_at: completedAt,
        })
        .select("id")
        .single();

      if (bookErr || !booking) {
        throw new Error(`Failed to insert booking #${bIdx}: ${bookErr?.message}`);
      }
      createdBookings++;

      // Ledger: escrow_hold on request
      const ledgerEntries: Array<{
        user_id: string;
        amount: number;
        type: "escrow_hold" | "escrow_release" | "refund";
        booking_id: string;
        note: string;
        created_at: string;
      }> = [
        {
          user_id: learnerId,
          amount: -1,
          type: "escrow_hold",
          booking_id: booking.id,
          note: "Escrow hold on booking request",
          created_at: createdAt,
        },
      ];
      balances.set(learnerId, (balances.get(learnerId) ?? 0) - 1);

      if (status === "completed" && completedAt) {
        ledgerEntries.push({
          user_id: teacherId,
          amount: 1,
          type: "escrow_release",
          booking_id: booking.id,
          note: "Credit released on completed session",
          created_at: completedAt,
        });
        balances.set(teacherId, (balances.get(teacherId) ?? 0) + 1);
      } else if (status === "cancelled" || status === "declined") {
        ledgerEntries.push({
          user_id: learnerId,
          amount: 1,
          type: "refund",
          booking_id: booking.id,
          note: `Escrow refunded (${status})`,
          created_at: scheduledAt,
        });
        balances.set(learnerId, (balances.get(learnerId) ?? 0) + 1);
      }

      const { error: ledErr } = await supabase
        .from("credit_ledger")
        .insert(ledgerEntries);
      if (ledErr) {
        throw new Error(`Failed to insert ledger entries: ${ledErr.message}`);
      }

      // Chat messages & reviews for completed bookings
      if (status === "completed" && completedAt) {
        const script = CHAT_SCRIPT_SETS[bIdx % CHAT_SCRIPT_SETS.length];
        const msgCount = Math.min(8, Math.max(3, script.length));
        const startMs = new Date(createdAt).getTime();
        const endMs = new Date(completedAt).getTime();
        const stepMs = Math.max(60_000, Math.floor((endMs - startMs) / (msgCount + 1)));

        const messageRows = script.slice(0, msgCount).map((body, mIdx) => ({
          booking_id: booking.id,
          sender_id: mIdx % 2 === 0 ? learnerId! : teacherId,
          body,
          created_at: new Date(startMs + stepMs * (mIdx + 1)).toISOString(),
        }));

        const { error: msgErr } = await supabase
          .from("messages")
          .insert(messageRows);
        if (msgErr) {
          throw new Error(`Failed to insert messages: ${msgErr.message}`);
        }
        createdMessages += messageRows.length;

        // Reviews from both sides (mostly 4 & 5, a few 3)
        const learnerRating = bIdx % 9 === 0 ? 3 : bIdx % 3 === 0 ? 4 : 5;
        const teacherRating = bIdx % 11 === 0 ? 3 : bIdx % 4 === 0 ? 4 : 5;

        const { error: revErr } = await supabase.from("reviews").insert([
          {
            booking_id: booking.id,
            reviewer_id: learnerId,
            reviewee_id: teacherId,
            rating: learnerRating,
            comment: LEARNER_COMMENTS[bIdx % LEARNER_COMMENTS.length],
            created_at: completedAt,
          },
          {
            booking_id: booking.id,
            reviewer_id: teacherId,
            reviewee_id: learnerId,
            rating: teacherRating,
            comment: TEACHER_COMMENTS[bIdx % TEACHER_COMMENTS.length],
            created_at: completedAt,
          },
        ]);
        if (revErr) {
          throw new Error(`Failed to insert reviews: ${revErr.message}`);
        }
        createdReviews += 2;
      }
    }

    // Verify no negative balances
    for (const [uid, bal] of balances.entries()) {
      if (bal < 0) {
        throw new Error(`Negative balance detected for ${uid}: ${bal}`);
      }
    }
  }

  console.log("\n=== Community Seed Summary ===");
  console.log(`Members created this run: ${createdMembersCount} (total in script: ${memberIds.length})`);
  console.log(`Distinct areas used: ${usedAreaIds.size}`);
  console.log(`Active offerings (demo members): ${allOfferings.length}`);
  console.log(`Bookings created: ${createdBookings}`);
  console.log(`Messages created: ${createdMessages}`);
  console.log(`Reviews created: ${createdReviews}`);

  if (showcaseCredentials.length > 0) {
    console.log("\n=== Showcase Accounts (save these now; not stored anywhere) ===");
    for (const acc of showcaseCredentials) {
      console.log(`- [${acc.role}] ${acc.email} / ${acc.password}`);
    }
  } else {
    console.log("\nShowcase accounts already existed (passwords unchanged).");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
