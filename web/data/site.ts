export const site = {
  brandName: "My DEPI's Journey - Hassan",
  title: "My DEPI's Journey - Hassan · Data Engineering Track Complete",
  shortTitle: "My DEPI's Journey - Hassan",
  description:
    "Hassan Gebril's completed Digital Egypt Pioneers Initiative Microsoft Data Engineering track: ten modules, the NVIP capstone, collaborations, and the code behind every skill.",
  url: 'https://depi-tasks-pi.vercel.app',
  author: 'Hassan Gebril',
  repo: 'https://github.com/HassanG04/DEPI_TASKS',
  github: 'https://github.com/HassanG04',
  linkedin: 'https://www.linkedin.com/in/hassan-gebrill-98a08a299/',
  program: 'Digital Egypt Pioneers Initiative',
  track: 'Microsoft Data Engineering',
  round: 'Round 5',
  group: 'ALX5_AIS5_S1',
  instructor: 'Eng. Mohamed Hamed',
};

export const capstoneLinks = {
  live: 'https://ai-in-space.azurewebsites.net/',
  repo: 'https://github.com/HassanG04/AI_in_Space',
};

export type PhaseId = 'foundations' | 'core' | 'pipelines' | 'cloud' | 'capstone';

export const phases: { id: PhaseId; title: string; blurb: string }[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    blurb: 'How data engineers think, write code, and work with AI assistants.',
  },
  {
    id: 'core',
    title: 'Data Core',
    blurb: 'Relational databases and Python for real data work.',
  },
  {
    id: 'pipelines',
    title: 'Pipelines at Scale',
    blurb: 'Repeatable, validated pipelines and distributed processing.',
  },
  {
    id: 'cloud',
    title: 'Cloud & Production',
    blurb: 'Azure data services, shipping to production, and AI in the data stack.',
  },
  {
    id: 'capstone',
    title: 'Capstone',
    blurb: 'Everything above, combined in one deployed platform.',
  },
];

export const techStack = [
  'Python',
  'pandas',
  'NumPy',
  'PyArrow',
  'Parquet',
  'T-SQL',
  'SQL Server',
  'Azure SQL',
  'Azure App Service',
  'Managed Identity',
  'Apache Spark',
  'Jupyter',
  'Flask',
  'Selenium',
  'REST APIs',
  'scikit-learn',
  'PyTorch',
  'ONNX Runtime',
  'RAG',
  'GitHub Actions',
  'pytest',
  'Vercel',
  'React',
  'Vite',
];

export const skillGroups = [
  {
    title: 'Ingestion & Processing',
    icon: 'download',
    items: ['REST API ingestion', 'Browser automation', 'pandas transformations', 'Parquet / PyArrow', 'Spark concepts'],
  },
  {
    title: 'Modelling & Storage',
    icon: 'database',
    items: ['Relational modelling & ERDs', 'T-SQL: CTEs, windows, functions', 'Stored procedures & views', 'Azure SQL', 'Medallion layers'],
  },
  {
    title: 'Quality & Reliability',
    icon: 'shield',
    items: ['Schema validation', 'Reject handling', 'Idempotent outputs', 'Reconciliation checks', 'pytest + CI'],
  },
  {
    title: 'Cloud & Delivery',
    icon: 'cloud',
    items: ['Azure App Service', 'Managed identity', 'GitHub Actions CI/CD', 'Health & smoke tests', 'Vercel static hosting'],
  },
  {
    title: 'AI for Data',
    icon: 'sparkles',
    items: ['Prompt design', 'Feature preparation', 'ONNX model serving', 'Retrieval-augmented generation', 'Honest evaluation'],
  },
];

export interface ProfileIdCard {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  image?: string;
  linkedin: string;
  linkedinHeadline: string;
  linkedinBio: string;
  projectPartLabel: string;
  projectPart: string;
  isMe?: boolean;
  isTeamLeader?: boolean;
}

export const capstone = {
  name: 'NVIP',
  fullName: 'NASA Visual Intelligence Platform',
  tagline: 'Beyond observation. Into discovery.',
  summary:
    'A cloud-hosted scientific platform that brings mission catalogs, light curves, satellite imagery and research papers into one web experience. You can inspect an observation, see how it was prepared, and see what an analysis can support.',
  workspaces: [
    {
      title: 'Exoplanet Explorer',
      icon: 'orbit',
      text: 'Look up Kepler and TESS records, simulate a transit, and classify photometry with tabular or folded-curve models.',
    },
    {
      title: 'Earth Observation',
      icon: 'globe',
      text: 'Compare two satellite views of the same footprint and review vegetation gain and loss, alignment, and usable coverage.',
    },
    {
      title: 'Research Center',
      icon: 'book',
      text: 'Ask cited questions, inspect quoted evidence, search curated passages and Crossref, and collaborate in private rooms.',
    },
    {
      title: 'Analytics & Insights',
      icon: 'chart',
      text: 'Explore prepared scientific summaries or profile an uploaded CSV in browser workers and export charts.',
    },
  ],
  medallion: [
    {
      layer: 'Bronze',
      text: 'Supplied mission catalogs, target manifests, paired satellite imagery, and research references preserved with provenance.',
    },
    {
      layer: 'Silver',
      text: 'Validated, unit-standardized catalog tables, signal metadata, registered imagery pairs, and extracted cited passages.',
    },
    {
      layer: 'Gold',
      text: 'Consumer-shaped releases: versioned priority catalog, transit-masked light-curve views, and indexed retrieval windows.',
    },
  ],
  models: [
    { system: 'Tabular RBF SVM', population: 'Kepler & TESS catalog signals', result: '79.8% accuracy · 81.6% balanced' },
    { system: 'Visual RBF SVM', population: 'Phase-folded transit plots', result: '77.5% accuracy · 78.1% balanced' },
    { system: 'Vegetation change, ResNet18 (ONNX)', population: 'Held-out city pairs', result: '26.72% localization recall' },
    { system: 'Ask NVIP retrieval + reader', population: 'Evaluation question suite', result: 'Grounded citations · declines unsupported queries' },
  ],
  stack: [
    { layer: 'Web application', tech: 'React, React Router, Vite, Plotly, Web Workers' },
    { layer: 'Data preparation', tech: 'Python, pandas, NumPy, PyArrow, Jupyter, Parquet, JSONL' },
    { layer: 'Intelligence', tech: 'scikit-learn, PyTorch training, ONNX Runtime, MiniLM + cross-encoder RAG' },
    { layer: 'Persistence & hosting', tech: 'Azure SQL, T-SQL procedures, pyodbc, Azure App Service + managed identity' },
    { layer: 'CI/CD & verification', tech: 'GitHub Actions, Playwright, axe, Python unittest, smoke tests' },
  ],
  role: {
    title: 'Repository owner & integration lead',
    points: [
      'Owned the repository, branch workflow and release integration for all five team members.',
      'Built the Azure deployment pipeline: App Service packaging, managed-identity SQL access, health and smoke checks.',
      'Engineered the light-curve Medallion flow: MAST acquisition, Bronze inventory, Silver reconciliation, transit-masked Gold views with per-star lineage.',
      'Trained and evaluated the satellite vegetation-change models with frozen geographic hold-outs, then served one release model.',
    ],
  },
  team: [
    {
      id: 'fares-hesham',
      name: 'Fares Hesham',
      shortName: 'Fares H.',
      initials: 'FH',
      image: '/team/fares-hesham.webp',
      linkedin: 'https://www.linkedin.com/in/fares-hisham-a862a1375/',
      linkedinHeadline: 'Data Engineering Trainee · DEPI Round 5',
      linkedinBio:
        'Microsoft Data Engineering trainee focused on data pipelines, SQL, Python analytics, and translating complex technical architectures into clear engineering documentation.',
      projectPartLabel: 'Part in NVIP',
      projectPart:
        'Authored the end-to-end architecture diagrams, project infographic, exoplanet dataset documentation, and final NVIP presentation.',
    },
    {
      id: 'fares-ahmed',
      name: 'Fares Ahmed',
      shortName: 'Fares A.',
      initials: 'FA',
      image: '/team/fares-ahmed.webp',
      linkedin: 'https://www.linkedin.com/in/fares-ahmed-72466532a/',
      linkedinHeadline: 'Data Engineering Trainee · DEPI Round 5',
      linkedinBio:
        'Microsoft Data Engineering trainee building relational schemas, SQL Server & Azure SQL databases, and structured ETL loads for analytical applications.',
      projectPartLabel: 'Part in NVIP',
      projectPart:
        'Designed and provisioned the Azure SQL scientific and account database schemas, fixed source data bugs, and loaded the cleaned catalog tables.',
    },
    {
      id: 'hassan-gebril',
      name: 'Hassan Gebril',
      shortName: 'Hassan',
      initials: 'HG',
      image: '/team/hassan-gebril.webp',
      linkedin: 'https://www.linkedin.com/in/hassan-gebrill-98a08a299/',
      linkedinHeadline: 'AI & Data Science · AASTMT · DEPI Round 5',
      linkedinBio:
        'B.Sc. Artificial Intelligence (Data Science track) student at AASTMT in Alexandria, Egypt. AI & Data Engineer focused on computer vision, ML evaluation, Python pipelines, and competitive programming.',
      projectPartLabel: 'Part in NVIP',
      projectPart:
        'Repository owner and integration lead — built the light-curve Medallion pipeline, trained and evaluated satellite vegetation-change models, and set up Azure App Service CI/CD.',
      isMe: true,
    },
    {
      id: 'zeina-emad',
      name: 'Zeina Emad',
      shortName: 'Zeina',
      initials: 'ZE',
      image: '/team/zeina-emad.webp',
      linkedin: 'https://www.linkedin.com/in/zeina-hussein-132203328/',
      linkedinHeadline: 'Engineering Student · Alexandria University · DEPI',
      linkedinBio:
        'Alexandria University engineering student and DEPI Microsoft Data Engineering trainee passionate about interactive data interfaces, analytics tooling, and accessible frontend engineering.',
      projectPartLabel: 'Part in NVIP',
      projectPart:
        'Built the React & Vite platform experience, Explorer/Researcher role views, companion audio controls, account settings, and browser-worker Analytics & Dashboard Builder.',
    },
    {
      id: 'shahd-usama',
      name: 'Shahd Usama',
      shortName: 'Shahd',
      initials: 'SU',
      image: '/team/shahd-usama.webp',
      linkedin: 'https://www.linkedin.com/in/shahd-usama-539815194/',
      linkedinHeadline: 'Team Leader (NVIP) · AI & Data Engineering · DEPI Round 5',
      linkedinBio:
        'DEPI Microsoft Data Engineering trainee working across NLP, semantic retrieval, evidence-grounded language systems, and data workflows.',
      projectPartLabel: 'Part in NVIP',
      projectPart:
        'Team Leader of NVIP — led the five-person capstone team and built the Ask NVIP Research RAG system (lexical + MiniLM retrieval, cross-encoder re-ranking, FLAN-T5 grounded answering, and citation evaluation).',
      isTeamLeader: true,
    },
  ] satisfies ProfileIdCard[],
};

export const museumCollab = {
  title: 'Udjat',
  subtitle: "Egypt's Museums, One Journey",
  badge: 'DEPI Collaboration · Frontend, NLP, Regression & Forecasting',
  summary:
    "Outside my own capstone, I also collaborated on Udjat — another DEPI data-engineering platform led by Habiba Khaled that turns Egypt's museums, artifacts, historical figures, hotels, and live weather into one bilingual visitor journey.",
  myContribution:
    'Worked on Frontend and AI: built the grounded NLP museum assistant, regression model, and forecasting model alongside the interactive bilingual English/Arabic web experience, talking pharaoh portraits (MediaPipe + WebGL), Leaflet maps, and theming.',
  live: 'https://udjatweb.z1.web.core.windows.net',
  repo: 'https://github.com/HassanG04/depi_museum',
  image: '/images/udjat-museum.jpg',
  tags: ['NLP Assistant', 'Regression Model', 'Forecasting Model', 'Frontend UI', 'Bilingual EN / AR'],
  team: [
    {
      id: 'habiba-khaled',
      name: 'Habiba Khaled Hassan',
      shortName: 'Habiba',
      initials: 'HK',
      image: '/team/habiba-khaled.webp',
      linkedin: 'https://www.linkedin.com/in/habiba-khaled216/',
      linkedinHeadline: 'Team Leader (Udjat) · Data Engineer · Alexandria University',
      linkedinBio:
        'Computer and Communication Engineering undergraduate at Alexandria University (Alexandria, Egypt). Turns scattered raw data into structured, usable workflows through Python, SQL, pandas, and ETL pipelines.',
      projectPartLabel: 'Part in Udjat',
      projectPart:
        'Team Leader of the Udjat DEPI museum platform — led the team, Databricks Medallion pipeline, visual themes, and cultural dataset curation.',
      isTeamLeader: true,
    },
    {
      id: 'hassan-udjat',
      name: 'Hassan Gebril',
      shortName: 'Hassan',
      initials: 'HG',
      image: '/team/hassan-gebril.webp',
      linkedin: 'https://www.linkedin.com/in/hassan-gebrill-98a08a299/',
      linkedinHeadline: 'AI & Data Science · AASTMT · DEPI Round 5',
      linkedinBio:
        'B.Sc. Artificial Intelligence (Data Science track) student at AASTMT in Alexandria, Egypt. AI & Data Engineer focused on NLP, ML modeling, computer vision, Python pipelines, and competitive programming.',
      projectPartLabel: 'Part in Udjat',
      projectPart:
        'Built the NLP museum assistant, regression model, and forecasting model alongside the interactive bilingual frontend experience.',
      isMe: true,
    },
    {
      id: 'seif-eldeen',
      name: 'Seif el Deen',
      shortName: 'Seif',
      initials: 'SD',
      image: '/team/seif-eldeen.webp',
      linkedin: 'https://www.linkedin.com/in/seif-e-mostafa-4a6800332/',
      linkedinHeadline: 'CS & AI Student · E-JUST · E-JUST Robotics',
      linkedinBio:
        'CS & AI student at the Egypt-Japan University of Science and Technology (E-JUST) in Alexandria, Software Engineer at E-JUST Robotics, and 2025 ECPC Finalist.',
      projectPartLabel: 'Part in Udjat',
      projectPart:
        'Collected the museum and cultural datasets and built the data ingestion workflows feeding the Udjat platform.',
    },
  ] satisfies ProfileIdCard[],
};

export const specialThanks = {
  eyebrow: 'Special thanks',
  title: 'The mentor and cohort who made it <em>unforgettable</em>.',
  lead: 'Technical tracks are built on code, pipelines, and cloud deployments — but what made DEPI truly fabulous were the people in the room every week.',
  instructor: {
    photo: '/images/depi-instructor.jpg',
    caption: 'With Eng. Mohamed Hamed — thank you for the endless patience, sharp feedback, and genuine care.',
    note: 'A huge thank you to Eng. Mohamed Hamed for his outstanding effort, clear teaching, and constant support throughout our DEPI Microsoft Data Engineering journey. He pushed us past toy notebooks to build real, cloud-deployed engineering systems.',
    profile: {
      id: 'mohamed-hamed',
      name: 'Eng. Mohamed Hamed',
      shortName: 'Eng. Mohamed',
      initials: 'MH',
      image: '/team/mohamed-hamed.webp',
      linkedin: 'https://www.linkedin.com/in/mohammed-hamed-b81064195/',
      linkedinHeadline: 'DEPI · Microsoft Data Engineering Instructor',
      linkedinBio:
        'Data engineering instructor and mentor guiding Digital Egypt Pioneers Initiative cohorts across Python, SQL Server, data pipelines, Big Data, Azure data services, and production capstones.',
      projectPartLabel: 'Mentorship & Supervision',
      projectPart:
        'Guided Round 5 (ALX5_AIS5_S1) from day one through graduation and supervised our NVIP capstone from architecture to live Azure release.',
    } satisfies ProfileIdCard,
  },
  group: {
    photo: '/images/depi-group.jpg',
    title: 'Our Fabulous DEPI Group',
    cohort: 'Round 5 · ALX5_AIS5_S1',
    note: 'Special thanks to every single classmate in our DEPI group — you were fabulous. From debugging SQL queries and pandas pipelines together to celebrating capstone demos, sharing this track with all of you made every hour worth it.',
  },
};
