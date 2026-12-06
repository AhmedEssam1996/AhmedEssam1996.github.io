/* =========================================================================
   PORTFOLIO CONTENT — the only file you need to edit for text.
   Sourced from Ahmed's CV (assets/Ahmed-Essam-CV.pdf) and
   github.com/AhmedEssam1996 (profile README + repositories).
   ========================================================================= */
window.PORTFOLIO = {
  name: "Ahmed Essam",
  fullName: "Ahmed Essam Mohamed",
  role: "AI Engineer",
  location: "Cairo, Egypt",
  email: "ahmedessamda22@gmail.com",        // from the GitHub profile README
  cvUrl: "assets/Ahmed-Essam-CV.pdf",
  links: [
    { label: "GitHub",   url: "https://github.com/AhmedEssam1996" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/ahmed-essam12/" },
  ],

  // Ahmed's photo: shown in the chat header, and in place of the robot
  // on devices without WebGL.
  character: "assets/ahmed.jpg",

  // Facts the assistant uses to answer questions.
  profile: {
    years: 2,
    locationAr: "القاهرة، مصر",
    education: "B.Sc. in Biomedical Engineering from HTI University",
    educationAr: "بكالوريوس الهندسة الطبية الحيوية من جامعة HTI",
    languages: ["Arabic", "English"],
    languagesAr: ["العربي", "الإنجليزي"],
    certificates: ["Developing LLM Applications with LangChain", "Data Engineer in Python", "Associate Data Engineer in SQL", "Data Science Diploma"],
    certificatesAr: "أربع شهادات: بناء تطبيقات الـLLM بـLangChain، ومهندس بيانات بـPython، ومهندس بيانات مساعد بـSQL، ودبلومة علوم البيانات.",
  },

  // The 3D assistant robot.
  assistant: {
    name: "Rafiq",
    nameAr: "رفيق",
    greeting: "أهلاً بيك! أنا رفيق، مساعد أحمد. اسألني عن الخبرة، أو المشاريع، أو الأدوات اللي في شغل أحمد. ولو حابب تكلّمني إنجليزي، ماشي برضه.",
    suggestions: ["مين أحمد؟", "الشغل الحالي إيه؟", "وريني شغل الـRAG", "أحمد يعرف PyTorch؟", "إيه أهم المشاريع؟", "أتواصل إزاي؟"],
    // labels shown on the speech bubble for each section
    labels: { hero: "أهلاً", about: "عن أحمد", work: "المشاريع", experience: "الخبرة", stack: "الأدوات", contact: "تواصل", idle: "زززز", cv: "السي ڤي", copied: "اتنسخ", come: "جيت", hello: "أهلاً" },
    // Optional: URL of your own LLM backend. It receives POST {question, profile}
    // and must return {answer}. Leave empty to use the built-in engine.
    endpoint: "",
  },

  hero: {
    tag: "AI Engineer · Cairo",
    headline: ["Engineering", "Intelligent Systems"],
    summary:
      "I build LLM agents, retrieval systems and Arabic document AI — from fine-tuning vision-language models to shipping the APIs that run them.",
  },

  about: {
    headline: ["Models With", "Purpose"],
    summary:
      "Biomedical engineer turned AI developer, with 2+ years across data science, big data and AI. I started with pipelines and predictive models; today I build agents, RAG and Arabic document AI — and deploy and monitor them in production.",
    capabilities: [
      { title: "LLM Agents",             text: "Tool-using agents with planners, policies and human approval gates — not just a prompt wrapped in an API." },
      { title: "RAG & Document AI",      text: "Retrieval over PDFs, Word, Excel and scans with LangChain, LlamaIndex, Chroma and pgvector." },
      { title: "Vision & Arabic OCR",    text: "PaddleOCR, EasyOCR and LoRA-tuned vision-language models for Arabic text, invoices and forms." },
      { title: "Data & Deployment",      text: "ETL with Airflow and Spark, SQL Server and Postgres, and FastAPI services packaged with Docker." },
    ],
  },

  projects: [
    {
      title: "MyWork AI",
      kind: "Agent · Work operating system",
      text: "Unifies Outlook, Teams, Calendar and GoodDay into one data model, with a tool-using agent that searches, summarises, preps meetings and performs actions only after human approval.",
      stack: ["FastAPI", "Next.js", "pgvector", "Redis", "Microsoft Graph"],
      metric: { value: "4", label: "work tools, one agent" },
      url: "https://github.com/AhmedEssam1996/ai-developer-agent-backend",
      note: "Emails are treated as untrusted input — they can never authorise an action.",
      textAr: "بيجمع Outlook وTeams والكالندر وGoodDay في مكان واحد، وفوقهم agent بيدوّر ويلخّص ويحضّر الاجتماعات، ومش بينفّذ أي حاجة غير بعد موافقة صاحب الشغل.",
      noteAr: "حتة حلوة هنا: أي إيميل جاي من برّه بيتعامل إنه مش موثوق، ومينفعش يخلّي الـagent يعمل حاجة لوحده.",
    },
    {
      title: "Multimodal Resume Analyst",
      kind: "Document AI · Multimodal",
      text: "An end-to-end pipeline using multimodal transformers to pull context-aware data from CVs and other unstructured documents. A custom “Forensic Extraction” module keeps the spatial context of multi-column layouts.",
      stack: ["PyTorch", "Transformers", "OCR", "NLP"],
      metric: { value: "~25%", label: "better data integrity vs. standard OCR" },
      url: "https://github.com/AhmedEssam1996/AhmedEssam1996/blob/main/cv_extractor.ipynb",
      note: "Two-column CVs break most OCR. This one reads them in the right order.",
      textAr: "pipeline كامل بيستخدم multimodal transformers عشان يطلّع البيانات من السي ڤيهات والمستندات اللي مش منظمة، وفيه موديول اسمه Forensic Extraction بيحافظ على ترتيب الأعمدة.",
      noteAr: "السي ڤي اللي فيه عمودين بيبوّظ أغلب الـOCR. ده بقى بيقراه صح، وأحسن بحوالي 25%.",
    },
    {
      title: "Arabic OCR & Document AI",
      kind: "Vision-language · Arabic NLP",
      text: "Arabic text extraction with Qwen2-VL that preserves the original formatting and layout, plus a LoRA fine-tune (PEFT + bitsandbytes) for structured fields from Arabic invoices. Gradio demo for Colab and Kaggle.",
      stack: ["Qwen2-VL", "Transformers", "PEFT", "Gradio"],
      metric: { value: "2B", label: "VLM, LoRA-tuned" },
      url: "https://github.com/AhmedEssam1996/AhmedEssam1996/blob/main/Arabic_Invoice_Intelligence_System.ipynb",
      note: "Built for digital archiving — Arabic documents in, searchable text out.",
      textAr: "بيطلّع النص العربي من صور المستندات باستخدام Qwen2-VL من غير ما يبوّظ التنسيق، ومعاه fine-tune بـLoRA عشان يقرا الفواتير العربي ويطلّع منها البيانات.",
      noteAr: "ده معمول للأرشفة الرقمية: تدّيله ورق عربي، يطلّعلك نص تقدر تدوّر فيه.",
    },
    {
      title: "RAG Document Assistant",
      kind: "RAG · Question answering",
      text: "Ask questions over uploaded files: sentence-transformer embeddings, FAISS or Chroma vector search and Llama models orchestrated with LangChain, behind a FastAPI backend. Handles PDFs, Word, Excel and scanned pages.",
      stack: ["LangChain", "FAISS", "Chroma", "FastAPI"],
      metric: { value: "70B", label: "Llama 3.3 via Groq" },
      url: "https://github.com/AhmedEssam1996/AhmedEssam1996/blob/main/DMS_Zone.ipynb",
      note: "Scanned pages go through OCR first, so nothing gets skipped.",
      textAr: "تسأل على ملفاتك، PDF أو Word أو Excel أو حتى ورق متصوّر، وهو يدوّر فيها بـFAISS أو Chroma ويجاوبك بـLlama عن طريق LangChain وFastAPI.",
      noteAr: "الصفحات المتصوّرة بتعدّي على OCR الأول، فمفيش حاجة بتضيع.",
    },
    {
      title: "Offline Arabic OCR",
      kind: "OCR · Local LLM",
      text: "A fully offline web app: PaddleOCR extracts Arabic text and a local Ollama model corrects the errors, behind a right-to-left interface.",
      stack: ["PaddleOCR", "Ollama", "Flask", "RTL UI"],
      metric: { value: "0", label: "cloud API calls" },
      url: "https://github.com/AhmedEssam1996/new-ocr",
      note: "Raw OCR on the left, LLM-cleaned text on the right.",
      textAr: "أبلكيشن شغال أوفلاين خالص: PaddleOCR بيقرا النص العربي، وموديل محلي على Ollama بيصلّح الغلطات، والواجهة كلها من اليمين للشمال.",
      noteAr: "ولا request واحد بيطلع على الإنترنت. كله على الجهاز.",
    },
    {
      title: "Voice Chatbot",
      kind: "Speech · Conversational AI",
      text: "Talk to it: Whisper large-v3-turbo transcribes speech and Llama 3.3 70B replies, served from a lightweight Express backend.",
      stack: ["Whisper", "Llama 3.3", "Groq", "Express"],
      metric: { value: "2", label: "models, one conversation" },
      url: "https://github.com/AhmedEssam1996/voice-chat-bot",
      note: "Built on Groq for near-instant responses.",
      textAr: "تكلّمه بصوتك: Whisper بيحوّل الكلام لنص، وLlama 3.3 بيرد، والاتنين على Groq فالرد بييجي بسرعة.",
      noteAr: "معمول على Groq، فالرد بييجي في ثانية.",
    },
    {
      title: "EBS HR Chatbot",
      kind: "Enterprise · Tool routing",
      text: "Routes HR questions like leave balance to EBS (Enterprise Business Suite) API calls — mocked for now — and everything else to a local Gemma model, packaged with Docker Compose.",
      stack: ["FastAPI", "Node.js", "Ollama", "Docker"],
      metric: { value: "2B", label: "Gemma, on-prem" },
      url: "https://github.com/AhmedEssam1996/chatbot-ebs-integration",
      note: "Company data stays on company servers.",
      textAr: "شات بوت للـHR: أسئلة زي رصيد الإجازات بتروح لـAPI بتاع EBS (لسه mock دلوقتي)، وأي سؤال تاني بيرد عليه Gemma شغال محلي، وكله متغلّف بـDocker Compose.",
      noteAr: "بيانات الشركة بتفضل على سيرفرات الشركة.",
    },
    {
      title: "Predictive Models",
      kind: "Classic ML · Healthcare & mobility",
      text: "Breast cancer (97%), diabetes (94%), obesity KNN (87%) and taxi fare regression (82%), each with full EDA in Python and Power BI — where the biomedical background shows.",
      stack: ["scikit-learn", "Pandas", "Power BI", "SQL Server"],
      metric: { value: "97%", label: "breast cancer accuracy" },
      url: "https://github.com/AhmedEssam1996/Breast-Cancer-EDA-and-Prediction",
      note: "This is where Ahmed's Biomedical Engineering degree pays off.",
      textAr: "موديلات تنبؤ: سرطان الثدي بدقة 97%، والسكر 94%، والسمنة بـKNN بدقة 87%، وأسعار التاكسي 82%، وكل واحد معاه تحليل كامل بـPython وPower BI.",
      noteAr: "هنا دراسة الهندسة الطبية بتبان.",
    },
  ],

  // From the CV (Nov 2026).
  experience: [
    { period: "Now",           role: "Junior AI Developer",  org: "Zone Trading Company · KSA",  text: "Developing AI solutions end to end — from data pipelines to production models that are deployed and monitored." },
    { period: "2024 — 2025",   role: "Big Data Engineer",    org: "Orange Digital Center · Egypt", text: "Processed large datasets with Hadoop and Spark, built ETL pipelines in Airflow and tuned PostgreSQL / SQL Server queries." },
    { period: "2022 — 2023",   role: "Data Scientist",       org: "Instant · Egypt",              text: "Built and optimised ML models (up to 92% accuracy), ran EDA and designed Power BI dashboards for data storytelling." },
    { period: "Degree",        role: "B.Sc. Biomedical Engineering", org: "HTI University",       text: "Graduation project: a voice-controlled wheelchair, graded Excellent." },
    { period: "Certificates",  role: "Certifications",       org: "4 certificates",               text: "Developing LLM Applications with LangChain · Data Engineer in Python · Associate Data Engineer in SQL · Data Science Diploma." },
  ],

  stack: [
    { group: "Models & LLMs", items: ["PyTorch", "Transformers", "LoRA / PEFT", "Ollama", "Whisper", "scikit-learn"] },
    { group: "RAG & Agents",  items: ["LangChain", "LlamaIndex", "FAISS", "ChromaDB", "pgvector", "PaddleOCR"] },
    { group: "Data",          items: ["Python", "SQL", "Hadoop", "Spark", "Airflow", "Power BI"] },
    { group: "Backend & Infra", items: ["FastAPI", "Docker", "Redis", "PostgreSQL", "Azure", "AWS"] },
  ],

  // What Rafiq says (Egyptian Arabic) as the visitor moves through the site.
  messages: {
    hero:       ["أهلاً! أنا رفيق، مساعد أحمد. دوس عليّا واسألني أي حاجة.", "شغل أحمد: agents، وأنظمة RAG، وذكاء اصطناعي بيفهم المستندات العربي."],
    about:      ["من الهندسة الطبية للذكاء الاصطناعي. حكاية حلوة.", "دي أقوى أربع حاجات في شغل أحمد."],
    work:       ["حط الماوس على أي مشروع وأنا أحكيلك عنه.", "تمن مشاريع، من الـagents لحد موديلات الطب."],
    experience: ["استنى أفكّر… علوم بيانات، وبعدين بيانات ضخمة، ودلوقتي ذكاء اصطناعي.", "كل شغلانة هنا زوّدت حاجة جديدة."],
    stack:      ["دي العدّة كلها! اسألني لو عايز تعرف أحمد يعرف أداة معيّنة.", "الأدوات بتتغير، بس الأساس ثابت."],
    contact:    ["عندك مشكلة صعبة في الـAI؟ ابعت لأحمد.", "دوس على الإيميل وهو يتنسخ على طول."],
    idle:       ["خخخ… حرّك الماوس عشان أصحى.", "لسه هنا؟ أنا موجود لو عايز تسأل عن أحمد."],
    come:       ["أنا جيت أهو! عايز تعرف إيه؟", "نعم؟ تحت أمرك."],
    copied:     "الإيميل اتنسخ! مستنيين رسالتك.",
    cv:         "ده السي ڤي، الخلاصة كلها فيه.",
    top:        "رجعنا للأول.",
  },
};
