// Master dataset for Student Career Guidance Application
export const INITIAL_USER = {
  name: "Student",
  email: "student@email.com",
  educationLevel: "Undergraduate (3rd Year, Computer Science)",
  interests: ["Artificial Intelligence", "Machine Learning", "Data Science", "Web Development"],
  avatar: null,
  joinDate: "October 2026",
};

export const CAREERS_DATA = [
  {
    id: "ai-ml-engineer",
    title: "AI/ML Engineer",
    tagline: "Build systems that learn from data.",
    matchPercent: 92,
    demand: "High demand",
    demandBadge: "high",
    category: "Tech",
    salaryRange: "₹12–28 LPA",
    experienceLevel: "Entry to Mid",
    growthRate: "+36% (High Growth)",
    chips: ["₹12–28 LPA", "High demand", "Remote/Hybrid"],
    overview: {
      description: "Train, evaluate and ship models that power search, recommendations and automation across modern software platforms.",
      keySkills: ["Python", "PyTorch", "TensorFlow", "Data Pipelines", "MLOps", "Transformers"],
      education: "Bachelor's degree in Computer Science, Data Science, Mathematics, or equivalent practical portfolio.",
      responsibilities: [
        "Design and implement machine learning models, algorithms, and deep learning pipelines.",
        "Pre-process large-scale structured and unstructured datasets for training.",
        "Evaluate model accuracy, latency, and resource efficiency for production deployment.",
        "Collaborate with backend engineers to integrate inference APIs into consumer products."
      ],
      roadmapId: "ai-ml-engineer"
    }
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    tagline: "Turn numbers into actionable business insights.",
    matchPercent: 86,
    demand: "Entry friendly",
    demandBadge: "entry",
    category: "Tech",
    salaryRange: "₹5–11 LPA",
    experienceLevel: "Entry level",
    growthRate: "+28% (Steady Growth)",
    chips: ["₹5–11 LPA", "Entry friendly", "Hybrid"],
    overview: {
      description: "Extract, clean, and visualize enterprise metrics to empower leaders to make confident data-driven decisions.",
      keySkills: ["SQL", "PowerBI / Tableau", "Python / R", "Statistics", "Excel"],
      education: "Degree in Business, Statistics, Economics, Engineering, or relevant certification.",
      responsibilities: [
        "Write complex SQL queries to extract data from data warehouses.",
        "Design visual dashboards tracking KPIs and performance metrics.",
        "Identify data trends and translate statistical discoveries for non-technical stakeholders."
      ],
      roadmapId: "data-analyst"
    }
  },
  {
    id: "nurse-practitioner",
    title: "Nurse Practitioner",
    tagline: "Deliver compassionate, advanced patient healthcare.",
    matchPercent: 74,
    demand: "Steady demand",
    demandBadge: "steady",
    category: "Health",
    salaryRange: "₹4.5–9 LPA",
    experienceLevel: "Licensed Professional",
    growthRate: "+45% (Critical Demand)",
    chips: ["₹4.5–9 LPA", "Steady demand", "On-site"],
    overview: {
      description: "Provide advanced diagnostic, preventive, and clinical medical services to diverse patient populations.",
      keySkills: ["Clinical Diagnosis", "Patient Care", "Pharmacology", "Emergency Triage", "Empathy"],
      education: "B.Sc. Nursing / M.Sc. with valid council registration.",
      responsibilities: [
        "Examine patients and take comprehensive health histories.",
        "Order, perform, and interpret diagnostic tests.",
        "Prescribe medications and formulate individualized care plans."
      ],
      roadmapId: "nurse-practitioner"
    }
  },
  {
    id: "ux-designer",
    title: "UX Designer",
    tagline: "Craft intuitive, delightful user experiences.",
    matchPercent: 70,
    demand: "Growing",
    demandBadge: "growing",
    category: "Design",
    salaryRange: "₹7–16 LPA",
    experienceLevel: "Entry to Mid",
    growthRate: "+22% (Growing)",
    chips: ["₹7–16 LPA", "Growing", "Remote Friendly"],
    overview: {
      description: "Research user behaviors, architect wireframes, and design human-centric digital interfaces.",
      keySkills: ["Figma", "User Research", "Wireframing", "Usability Testing", "Design Systems"],
      education: "Degree in Design, Human-Computer Interaction, or strong design portfolio.",
      responsibilities: [
        "Conduct user interviews and synthesis sessions.",
        "Create low and high-fidelity wireframes and interactive prototypes.",
        "Test designs with real users to eliminate usability friction."
      ],
      roadmapId: "ux-designer"
    }
  },
  {
    id: "product-manager",
    title: "Product Manager",
    tagline: "Bridge business, tech, and user experience.",
    matchPercent: 68,
    demand: "High demand",
    demandBadge: "high",
    category: "Business",
    salaryRange: "₹14–30 LPA",
    experienceLevel: "Mid to Senior",
    growthRate: "+25% (High Demand)",
    chips: ["₹14–30 LPA", "High demand", "Hybrid"],
    overview: {
      description: "Define product strategy, lead cross-functional roadmaps, and ship impactful solutions.",
      keySkills: ["Product Strategy", "Agile", "User Analytics", "Prioritization", "Roadmapping"],
      education: "Degree in Tech or Business / MBA preferred.",
      responsibilities: [
        "Define customer problem statements and PRDs.",
        "Prioritize engineering sprint backlogs for maximum business value.",
        "Analyze product metrics to optimize user acquisition and retention."
      ],
      roadmapId: "product-manager"
    }
  }
];

export const ROADMAPS = {
  "ai-ml-engineer": {
    careerId: "ai-ml-engineer",
    careerTitle: "AI/ML Engineer",
    steps: [
      {
        id: 1,
        title: "Python",
        subtitle: "Syntax, data structures, libraries",
        status: "done", // "done", "current", "pending"
        details: "Master core Python syntax, OOP, virtual environments, NumPy, and standard library manipulation."
      },
      {
        id: 2,
        title: "Mathematics",
        subtitle: "Linear algebra, probability",
        status: "done",
        details: "Matrix multiplications, eigenvalues, partial derivatives, Bayes rule, distributions, and gradient descent intuition."
      },
      {
        id: 3,
        title: "Data analysis",
        subtitle: "Pandas, visualisation",
        status: "done",
        details: "Exploratory data analysis, cleaning datasets, feature engineering, Matplotlib, Seaborn, and Plotly."
      },
      {
        id: 4,
        title: "Machine learning",
        subtitle: "Regression, trees, evaluation",
        status: "current",
        details: "Scikit-Learn, Linear/Logistic regression, Decision Trees, Random Forests, XGBoost, Cross-validation, ROC-AUC."
      },
      {
        id: 5,
        title: "Deep learning",
        subtitle: "Neural networks, transformers",
        status: "pending",
        details: "PyTorch fundamentals, CNNs for computer vision, RNNs/LSTMs, and Attention mechanisms / Transformer architectures."
      },
      {
        id: 6,
        title: "Projects",
        subtitle: "Build 2–3 portfolio projects",
        status: "pending",
        details: "Develop end-to-end applications: sentiment analysis pipeline, recommendation system, and deploy using FastAPI."
      },
      {
        id: 7,
        title: "Internship",
        subtitle: "Apply to ML internships",
        status: "pending",
        details: "Prepare resume, showcase GitHub repositories, practice LeetCode and ML system design interviews."
      },
      {
        id: 8,
        title: "AI/ML Engineer",
        subtitle: "Your target role",
        status: "pending",
        details: "Achieve full-time placement as an Associate / Junior AI/ML Engineer with industry impact."
      }
    ]
  },
  "data-analyst": {
    careerId: "data-analyst",
    careerTitle: "Data Analyst",
    steps: [
      { id: 1, title: "Spreadsheets & Excel", subtitle: "Pivot tables, lookup formulas", status: "done", details: "Master Excel modeling, XLOOKUP, PivotTables, and data cleaning." },
      { id: 2, title: "SQL & Databases", subtitle: "Joins, CTEs, window functions", status: "done", details: "Write analytical queries across PostgreSQL and cloud warehouses." },
      { id: 3, title: "Statistics & Probability", subtitle: "A/B testing, hypothesis testing", status: "current", details: "Interpret variance, p-values, confidence intervals, and cohort metrics." },
      { id: 4, title: "BI Dashboards", subtitle: "PowerBI & Tableau storytelling", status: "pending", details: "Build interactive executive KPI dashboards and automated reports." },
      { id: 5, title: "Python Analytics", subtitle: "Pandas, NumPy, Matplotlib", status: "pending", details: "Automate data transformation and exploratory analysis in Python." },
      { id: 6, title: "Portfolio & Placement", subtitle: "Case studies & interviews", status: "pending", details: "Publish 3 end-to-end analytics case studies and apply for analyst roles." }
    ]
  },
  "ux-designer": {
    careerId: "ux-designer",
    careerTitle: "UX Designer",
    steps: [
      { id: 1, title: "Design Fundamentals", subtitle: "Typography, color, hierarchy", status: "done", details: "Learn visual contrast, grid systems, and mobile typography." },
      { id: 2, title: "User Research", subtitle: "Interviews, personas, journeys", status: "current", details: "Conduct qualitative interviews and map user pain points." },
      { id: 3, title: "Wireframing & Figma", subtitle: "Components, auto-layout, variants", status: "pending", details: "Craft scalable design systems and interactive Figma prototypes." },
      { id: 4, title: "Usability Testing", subtitle: "Heuristic evaluation & iteration", status: "pending", details: "Run moderated usability tests and refine workflows." },
      { id: 5, title: "Case Studies", subtitle: "Portfolio & design critiques", status: "pending", details: "Document 3 problem-to-solution case studies and apply." }
    ]
  },
  "nurse-practitioner": {
    careerId: "nurse-practitioner",
    careerTitle: "Nurse Practitioner",
    steps: [
      { id: 1, title: "Clinical Foundations", subtitle: "Anatomy, physiology, triage", status: "done", details: "Build core medical sciences and bedside assessment mastery." },
      { id: 2, title: "Pharmacology & Care", subtitle: "Dosage, patient safety, ethics", status: "current", details: "Understand clinical pharmacology and evidence-based treatment protocols." },
      { id: 3, title: "Specialty Rotations", subtitle: "Supervised hospital practice", status: "pending", details: "Complete supervised clinical hours across emergency and primary care." },
      { id: 4, title: "Licensure & Practice", subtitle: "Council registration & placement", status: "pending", details: "Obtain nursing council registration and join hospital care teams." }
    ]
  },
  "product-manager": {
    careerId: "product-manager",
    careerTitle: "Product Manager",
    steps: [
      { id: 1, title: "Product Thinking", subtitle: "User needs & value propositions", status: "done", details: "Identify core user problems and define product metrics." },
      { id: 2, title: "PRDs & Roadmapping", subtitle: "RICE prioritization, Agile sprints", status: "current", details: "Write clear PRDs and align engineering and design teams." },
      { id: 3, title: "Analytics & SQL", subtitle: "Funnels, retention, A/B tests", status: "pending", details: "Measure adoption and iterate features from product telemetry." },
      { id: 4, title: "GTM & Interviews", subtitle: "Launches & product sense cases", status: "pending", details: "Prepare PM product-sense cases and target APM programs." }
    ]
  }
};

export const APTITUDE_TESTS = [
  {
    id: "career-fit",
    title: "Career Fit Assessment",
    duration: "12 min",
    questionCount: 3,
    badge: "15 questions · 12 min",
    category: "Fit",
    description: "Discover your psychological strengths, problem-solving preferences, and aligned career paths.",
    questions: [
      {
        id: 1,
        prompt: "When tackling a challenge, what energizes you the most?",
        options: [
          { text: "Analyzing patterns, statistics, and solving algorithmic puzzles", traits: { "ai-ml-engineer": 3, "data-analyst": 3 } },
          { text: "Designing visual layouts, interfaces, and empathizing with users", traits: { "ux-designer": 3 } },
          { text: "Collaborating with people, managing timelines, and driving vision", traits: { "product-manager": 3 } }
        ]
      },
      {
        id: 2,
        prompt: "I prefer building things to analysing them.",
        options: [
          { text: "Building", traits: { "ai-ml-engineer": 3, "ux-designer": 2 } },
          { text: "Analysing", traits: { "data-analyst": 3, "ai-ml-engineer": 2 } },
          { text: "Both equally", traits: { "ai-ml-engineer": 3, "data-analyst": 2, "product-manager": 2 } }
        ]
      },
      {
        id: 3,
        prompt: "Which work environment sounds most rewarding to you?",
        options: [
          { text: "High-tech software lab developing automated smart systems", traits: { "ai-ml-engineer": 3 } },
          { text: "Consulting or corporate office optimizing metrics and reporting", traits: { "data-analyst": 3 } },
          { text: "Creative studio crafting user-centered mobile apps", traits: { "ux-designer": 3 } }
        ]
      }
    ]
  },
  {
    id: "logical-reasoning",
    title: "Logical Reasoning",
    duration: "15 min",
    questionCount: 20,
    badge: "20 questions · 15 min",
    category: "Logic",
    description: "Evaluate your deductive reasoning, pattern recognition, and logical deduction abilities.",
    questions: [
      {
        id: 1,
        prompt: "If all AI models are software, and some software is open-source, what logically follows?",
        options: [
          { text: "Some AI models may be open-source", traits: { "ai-ml-engineer": 3 } },
          { text: "All AI models are open-source", traits: {} },
          { text: "No AI models can be open-source", traits: {} }
        ]
      },
      {
        id: 2,
        prompt: "Complete the numerical pattern: 2, 6, 12, 20, 30, ?",
        options: [
          { text: "42 (Difference increments by 2 each time)", traits: { "data-analyst": 3, "ai-ml-engineer": 2 } },
          { text: "40", traits: {} },
          { text: "38", traits: {} }
        ]
      }
    ]
  },
  {
    id: "numerical-ability",
    title: "Numerical Ability",
    duration: "18 min",
    questionCount: 20,
    badge: "20 questions · 18 min",
    category: "Math",
    description: "Benchmark your arithmetic aptitude, percentages, probability, and chart interpretation.",
    questions: [
      {
        id: 1,
        prompt: "A model's training loss drops by 20% in epoch 1 and 25% in epoch 2. What is the net percentage reduction?",
        options: [
          { text: "40% net reduction", traits: { "ai-ml-engineer": 3, "data-analyst": 3 } },
          { text: "45% net reduction", traits: {} },
          { text: "50% net reduction", traits: {} }
        ]
      }
    ]
  },
  {
    id: "verbal-skills",
    title: "Verbal Skills",
    duration: "10 min",
    questionCount: 15,
    badge: "15 questions · 10 min",
    category: "Communication",
    description: "Test reading comprehension, vocabulary precision, and clear technical communication.",
    questions: [
      {
        id: 1,
        prompt: "Which word best characterizes a system that adapts autonomously based on empirical experience?",
        options: [
          { text: "Heuristic / Adaptive", traits: { "ai-ml-engineer": 3 } },
          { text: "Static", traits: {} },
          { text: "Monolithic", traits: {} }
        ]
      }
    ]
  }
];

export const COURSES_DATA = [
  {
    id: "course-ml-specialization",
    title: "Machine Learning Specialization",
    provider: "Coursera / Stanford University",
    duration: "3 months (8 hrs/week)",
    level: "Beginner",
    pricingType: "Free Audit / Paid Certificate",
    fees: "Free to Audit (₹3,999/mo for certificate)",
    tagline: "Coursera · Stanford · Free to Audit",
    badge: "Industry Standard",
    category: "Machine Learning",
    about: "A foundational online program co-created by DeepLearning.AI and Stanford Online teaching core machine learning algorithms and practical implementation.",
    youLearn: "Supervised learning, logistic regression, decision trees, neural networks, and recommender systems.",
    rating: 4.9,
    enrolledCount: "480,000+",
    instructor: "Andrew Ng",
    officialUrl: "https://www.coursera.org/specializations/machine-learning-introduction",
    externalUrl: "https://www.coursera.org/specializations/machine-learning-introduction",
    chips: ["Coursera", "Stanford", "Andrew Ng", "Verified Certificate"]
  },
  {
    id: "course-cs50-harvard",
    title: "CS50x: Introduction to Computer Science",
    provider: "Harvard University / edX",
    duration: "12 weeks (Self-paced)",
    level: "Beginner",
    pricingType: "Free",
    fees: "100% Free",
    tagline: "Harvard University · edX · 100% Free",
    badge: "Free Access",
    category: "Computer Science",
    about: "Harvard University's flagship introduction to the intellectual enterprises of computer science and the art of programming.",
    youLearn: "Algorithmic thinking, C programming, Python, SQL, HTML/CSS, JavaScript, and Flask.",
    rating: 4.9,
    enrolledCount: "5,200,000+",
    instructor: "David J. Malan",
    officialUrl: "https://cs50.harvard.edu/x/",
    externalUrl: "https://cs50.harvard.edu/x/",
    chips: ["Harvard", "100% Free", "Self-paced"]
  },
  {
    id: "course-nptel-data-structures",
    title: "Programming, Data Structures & Algorithms Using Python",
    provider: "NPTEL / IIT Madras",
    duration: "8 weeks",
    level: "Intermediate",
    pricingType: "Free",
    fees: "Free (₹1,000 optional exam for IIT Certificate)",
    tagline: "NPTEL · IIT Madras · Govt Certified",
    badge: "Government Certified",
    category: "Programming",
    about: "Official NPTEL certified course by IIT Madras faculty covering core data structures, sorting, graphs, and algorithmic design.",
    youLearn: "Big-O complexity, stacks, queues, trees, heaps, graph traversal, and dynamic programming.",
    rating: 4.8,
    enrolledCount: "125,000+",
    instructor: "Prof. Madhavan Mukund",
    officialUrl: "https://nptel.ac.in/courses/106106145",
    externalUrl: "https://nptel.ac.in/courses/106106145",
    chips: ["NPTEL", "IIT Madras", "Govt Certified"]
  },
  {
    id: "course-google-data-analytics",
    title: "Google Data Analytics Professional Certificate",
    provider: "Google Career Certificates / Coursera",
    duration: "6 months (10 hrs/week)",
    level: "Beginner",
    pricingType: "Paid with Financial Aid",
    fees: "Financial Aid Available (₹1,200/mo)",
    tagline: "Google · Coursera · Financial Aid",
    badge: "Google Certified",
    category: "Data Science",
    about: "Hands-on curriculum engineered by Google data scientists preparing learners for junior data analyst positions.",
    youLearn: "Data cleaning, SQL querying in BigQuery, Tableau dashboards, and R programming.",
    rating: 4.8,
    enrolledCount: "2,100,000+",
    instructor: "Google Career Instructors",
    officialUrl: "https://grow.google/certificates/data-analytics/",
    externalUrl: "https://grow.google/certificates/data-analytics/",
    chips: ["Google", "SQL", "Tableau"]
  },
  {
    id: "course-khan-statistics",
    title: "Statistics and Probability Mastery",
    provider: "Khan Academy",
    duration: "Self-paced",
    level: "Foundational",
    pricingType: "Free",
    fees: "100% Free Forever",
    tagline: "Khan Academy · Self-paced · Free Forever",
    badge: "Free Access",
    category: "Mathematics",
    about: "Visual mastery of statistical theory essential for data analytics, machine learning, and AI model evaluation.",
    youLearn: "Descriptive statistics, normal distributions, confidence intervals, hypothesis testing, and regression.",
    rating: 4.9,
    enrolledCount: "950,000+",
    instructor: "Sal Khan",
    officialUrl: "https://www.khanacademy.org/math/statistics-probability",
    externalUrl: "https://www.khanacademy.org/math/statistics-probability",
    chips: ["Khan Academy", "Free Forever", "Math"]
  }
];

export const SCHOLARSHIPS_DATA = [
  {
    id: "nsp-post-matric",
    title: "NSP Post Matric Scholarship Scheme",
    amount: "₹20,000–₹50,000/yr + Tuition Waiver",
    targetLevel: "Undergraduate / Postgraduate",
    category: "Government",
    tagline: "National Scholarship Portal · Govt of India",
    badge: "Open For 2026-27",
    badgeType: "default",
    daysRemaining: 30,
    eligibility: "Enrolled in a recognized UG/PG degree with minimum 50% marks and family income under ₹2.5 LPA.",
    documents: "Aadhaar Card, Previous Marksheet, Income Certificate, Bank Passbook, College Fee Receipt.",
    provider: "Ministry of Electronics & IT / NSP",
    deadline: "December 31, 2026",
    officialUrl: "https://scholarships.gov.in/",
    externalUrl: "https://scholarships.gov.in/",
    chips: ["₹20k–₹50k / yr", "Government", "NSP Verified"]
  },
  {
    id: "aicte-pragati",
    title: "AICTE Pragati Scholarship for Girl Students",
    amount: "₹50,000 per year",
    targetLevel: "Female Technical Students (UG/Diploma)",
    category: "Government",
    tagline: "₹50,000/yr · AICTE Technical STEM",
    badge: "Closes Soon",
    badgeType: "warning",
    daysRemaining: 12,
    eligibility: "Female students admitted to 1st year of technical degree/diploma in an AICTE approved institution (family income < ₹8 LPA).",
    documents: "10th & 12th Marksheet, AICTE Allotment Letter, Income Certificate, Aadhaar, Bank Passbook.",
    provider: "All India Council for Technical Education (AICTE)",
    deadline: "December 15, 2026",
    officialUrl: "https://www.aicte-india.org/schemes/students-development-schemes/Pragati",
    externalUrl: "https://www.aicte-india.org/schemes/students-development-schemes/Pragati",
    chips: ["₹50,000 / yr", "Women in STEM", "AICTE"]
  },
  {
    id: "reliance-foundation-ug",
    title: "Reliance Foundation Undergraduate Scholarship",
    amount: "Up to ₹2,00,000",
    targetLevel: "1st Year Full-time Undergraduate",
    category: "Private Trust",
    tagline: "Up to ₹2,00,000 · Merit-cum-Means",
    badge: "Merit-cum-Means",
    badgeType: "default",
    daysRemaining: 22,
    eligibility: "1st year full-time UG students across any stream with minimum 60% in Class 12 and household income < ₹15 LPA.",
    documents: "Class 12 marksheet, household income proof, admission proof, aptitude test scorecard.",
    provider: "Reliance Foundation",
    deadline: "December 25, 2026",
    officialUrl: "https://www.reliancefoundation.org/scholarships",
    externalUrl: "https://www.reliancefoundation.org/scholarships",
    chips: ["Up to ₹2 Lakhs", "Private Trust", "Mentorship"]
  },
  {
    id: "tata-trusts-education-grant",
    title: "Tata Trusts Higher Education Grant",
    amount: "Up to ₹1,50,000 tuition support",
    targetLevel: "Undergraduate & Professional Courses",
    category: "Private Philanthropy",
    tagline: "Up to ₹1,50,000 · Merit & Need Based",
    badge: "Open Enrollment",
    badgeType: "default",
    daysRemaining: 35,
    eligibility: "Students pursuing engineering, medicine, or sciences in recognized Indian universities with strong academic records.",
    documents: "Income proof, university bonafide certificate, semester grade cards, fee structure.",
    provider: "Tata Trusts",
    deadline: "January 10, 2027",
    officialUrl: "https://www.tatatrusts.org/our-work/individual-grants-programme/education-grants",
    externalUrl: "https://www.tatatrusts.org/our-work/individual-grants-programme/education-grants",
    chips: ["Up to ₹1.5L", "Tata Trusts", "Tuition Grant"]
  }
];

export const JOBS_DATA = [
  {
    id: "job-tcs-ninja-digital",
    title: "Software Engineer (TCS NQT)",
    company: "Tata Consultancy Services (TCS)",
    sector: "Private",
    workType: "On-site / Hybrid",
    location: "Pan-India (Bengaluru, Hyderabad, Pune, Chennai)",
    salary: "₹4.5–9 LPA",
    tagline: "TCS · Pan-India · ₹4.5–9 LPA",
    badge: "Fresher Friendly",
    type: "Full-Time",
    deadline: "December 20, 2026",
    roleOverview: "Develop, test, and maintain enterprise software solutions across banking, healthcare, telecom, and cloud platforms.",
    requirements: "Foundational aptitude, coding in C++/Java/Python, OOP principles, SQL databases (60%+ throughout academics).",
    postedDate: "2 days ago",
    openings: 500,
    officialUrl: "https://www.tcs.com/careers/india",
    externalUrl: "https://www.tcs.com/careers/india",
    chips: ["TCS", "Pan-India", "₹4.5–9 LPA"]
  },
  {
    id: "job-zoho-software-developer",
    title: "Software Developer & ML Trainee",
    company: "Zoho Corporation",
    sector: "Private",
    workType: "On-site",
    location: "Chennai / Salem / Tenkasi",
    salary: "₹7.5–12 LPA",
    tagline: "Zoho · Chennai · ₹7.5–12 LPA",
    badge: "Product Engineering",
    type: "Full-Time",
    deadline: "December 28, 2026",
    roleOverview: "Design core web microservices, collaborative cloud editors, and applied NLP pipelines for Zoho SaaS suite.",
    requirements: "Strong mastery of Data Structures, Algorithms, C/Java/Python programming; open to all degrees.",
    postedDate: "Just now",
    openings: 45,
    officialUrl: "https://www.zoho.com/careers/",
    externalUrl: "https://www.zoho.com/careers/",
    chips: ["Zoho", "Chennai", "₹7.5–12 LPA"]
  },
  {
    id: "job-infosys-specialist-programmer",
    title: "Specialist Programmer & Systems Engineer",
    company: "Infosys",
    sector: "Private",
    workType: "Hybrid",
    location: "Bengaluru / Pune / Hyderabad",
    salary: "₹6.5–11 LPA",
    tagline: "Infosys · Bengaluru · ₹6.5–11 LPA",
    badge: "High Coding Standard",
    type: "Full-Time",
    deadline: "December 22, 2026",
    roleOverview: "Architect cloud-native microservices, optimize databases, and deliver client AI engineering solutions.",
    requirements: "Algorithmic problem solving, REST APIs, Java/Python, Docker, and full-stack web familiarity.",
    postedDate: "1 day ago",
    openings: 120,
    officialUrl: "https://www.infosys.com/careers.html",
    externalUrl: "https://www.infosys.com/careers.html",
    chips: ["Infosys", "Bengaluru", "₹6.5–11 LPA"]
  },
  {
    id: "job-wipro-wilp-project-engineer",
    title: "Project Engineer (Elite National Drive)",
    company: "Wipro",
    sector: "Private",
    workType: "Remote / Hybrid",
    location: "Remote / Pan-India",
    salary: "₹4–7 LPA",
    tagline: "Wipro · Remote / Pan-India · ₹4–7 LPA",
    badge: "Remote",
    type: "Full-Time",
    deadline: "January 5, 2027",
    roleOverview: "Build, test, and support enterprise web and cloud applications for global clients with structured mentorship.",
    requirements: "B.E./B.Tech in CS/IT/ECE with proficiency in Java, JavaScript/React, or Python and SQL.",
    postedDate: "3 days ago",
    openings: 150,
    officialUrl: "https://careers.wipro.com/",
    externalUrl: "https://careers.wipro.com/",
    chips: ["Wipro", "Remote", "₹4–7 LPA"]
  }
];

export const INTERNSHIPS_DATA = [
  {
    id: "intern-aicte-digital-india",
    title: "Digital India Internship (AICTE / MeitY)",
    company: "Ministry of Electronics & IT (MeitY)",
    sector: "Government",
    workType: "Hybrid",
    location: "New Delhi / Hybrid",
    duration: "3 months",
    stipend: "₹20,000 / month",
    tagline: "Govt of India · MeitY · ₹20,000/mo",
    badge: "Government",
    type: "Internship",
    deadline: "December 18, 2026",
    roleOverview: "Contribute to public digital infrastructure, e-governance platforms, and secure cloud microservices.",
    requirements: "Indian B.Tech/M.Tech/MCA/B.Sc. students (60%+ aggregate) skilled in Java, Python, REST APIs, and SQL.",
    officialUrl: "https://internship.aicte-india.org/",
    externalUrl: "https://internship.aicte-india.org/",
    chips: ["Government", "MeitY", "₹20,000/mo"]
  },
  {
    id: "intern-flipkart-leap",
    title: "Flipkart Leap Data & SWE Intern",
    company: "Flipkart",
    sector: "Private",
    workType: "Remote",
    location: "Remote / Bengaluru",
    duration: "3 months",
    stipend: "₹50,000 / month",
    tagline: "Flipkart · Remote · ₹50,000/mo",
    badge: "High Stipend",
    badgeType: "default",
    type: "Internship",
    deadline: "December 24, 2026",
    roleOverview: "Collaborate with engineering teams to build high-scale logistics tracking, A/B analytics, and search ranking systems.",
    requirements: "Pre-final/final year CS/IT students skilled in DSA, Python/Java, Pandas, and SQL.",
    officialUrl: "https://www.flipkartcareers.com/",
    externalUrl: "https://www.flipkartcareers.com/",
    chips: ["Flipkart", "Remote", "3 months"]
  },
  {
    id: "intern-swiggy-product-design",
    title: "Product Design & UX Intern",
    company: "Swiggy",
    sector: "Private",
    workType: "On-site",
    location: "Bengaluru",
    duration: "6 months",
    stipend: "₹40,000 / month",
    tagline: "Swiggy · On-site · Bengaluru · 6 months",
    badge: "PPO Opportunity",
    type: "Internship",
    deadline: "December 29, 2026",
    roleOverview: "Design consumer micro-interactions, refine live order tracking UI, and run usability evaluations.",
    requirements: "Design/HCI students with a strong Figma portfolio, prototyping skills, and design-system fundamentals.",
    officialUrl: "https://careers.swiggy.com/",
    externalUrl: "https://careers.swiggy.com/",
    chips: ["Swiggy", "Bengaluru", "6 months"]
  },
  {
    id: "intern-iit-madras-research",
    title: "Computer Vision & Robotics Research Intern",
    company: "IIT Madras Research Park",
    sector: "Academic / Research",
    workType: "On-site",
    location: "Chennai",
    duration: "2 months",
    stipend: "₹25,000 / month",
    tagline: "IIT Madras · On-site · Chennai · 2 months",
    badge: "Research Fellowship",
    badgeType: "warning",
    type: "Internship",
    deadline: "January 8, 2027",
    roleOverview: "Work with doctoral scholars on deep neural networks for autonomous drone imagery and obstacle avoidance.",
    requirements: "2nd/3rd/4th year engineering students experienced with Python, PyTorch, OpenCV, and linear algebra.",
    officialUrl: "https://www.iitm.ac.in/",
    externalUrl: "https://www.iitm.ac.in/",
    chips: ["IIT Madras", "On-site", "2 months"]
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "AICTE Pragati Scholarship Closing Soon",
    subtitle: "Closes in 12 days · ₹50,000/yr STEM support",
    badge: "Urgent",
    badgeType: "warning",
    timestamp: "10 mins ago",
    read: false,
    actionType: "scholarship",
    targetId: "aicte-pragati"
  },
  {
    id: "notif-2",
    title: "Your career assessment is ready",
    subtitle: "Personalized AI career recommendations updated",
    badge: "New",
    badgeType: "default",
    timestamp: "2 hours ago",
    read: false,
    actionType: "test-result",
    targetId: "ai-ml-engineer"
  },
  {
    id: "notif-3",
    title: "Recommended course for your roadmap",
    subtitle: "Machine Learning Specialization by Stanford & Andrew Ng",
    badge: "Course",
    badgeType: "default",
    timestamp: "Yesterday",
    read: true,
    actionType: "course",
    targetId: "course-ml-specialization"
  },
  {
    id: "notif-4",
    title: "Digital India Internship Open",
    subtitle: "Ministry of Electronics & IT · ₹20,000/mo",
    badge: "Internship",
    badgeType: "default",
    timestamp: "2 days ago",
    read: true,
    actionType: "internship",
    targetId: "intern-aicte-digital-india"
  }
];
