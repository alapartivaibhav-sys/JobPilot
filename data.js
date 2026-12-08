const STARTER_PROFILE = {
  name: 'Vaibhav Alaparthi', email: '', phone: '', location: 'Issaquah, WA', linkedin: '', fileName: 'Résumé profile',
  resume: `Bachelor of Science in Informatics, University of Washington. Expected graduation June 2029.
Python, Java, C++, C#, TypeScript, HTML/CSS, Flask, React Native, SQLAlchemy, NumPy, REST APIs, SQL, machine learning, data structures and algorithms, object-oriented programming.

VersarAI — Built Python tooling to evaluate AI agents. Developed JSON validation, regression testing with pytest and Hypothesis, deterministic HTML reporting, and tools to trace ranking and routing decisions.
AirMettle — Built screen-reader accessibility into a data analytics console. Extended REST APIs with structured column metadata and debugged integrations across backend services and AWS.
FIRST Robotics — Rebuilt a scouting backend with Python, Flask and SQLAlchemy. Built REST APIs and optimized SQL. Analyzed data with pandas and NumPy and built Matplotlib and Plotly visualizations.
Rectavia Studio — Built an in-app storefront with React and Tailwind CSS from Figma designs.`
};

const EVIDENCE = [
  ['Python','VersarAI · AI agent evaluation tooling'], ['Java','Listed in your technical skills'], ['C++','Listed in your technical skills'],
  ['C#','Listed in your technical skills'], ['TypeScript','Listed in your technical skills'], ['JavaScript','Listed in your technical skills'],
  ['HTML/CSS','VersarAI · deterministic HTML reporting'], ['Flask','FIRST Robotics · scouting backend'],
  ['React','Rectavia Studio · storefront built with React'], ['React Native','Listed in your technical skills'],
  ['SQLAlchemy','FIRST Robotics · scouting backend'], ['NumPy','FIRST Robotics · scouting data analysis'],
  ['Pandas','FIRST Robotics · scouting data analysis'], ['REST APIs','AirMettle · structured API metadata'],
  ['SQL','FIRST Robotics · database optimization'], ['Machine learning','Listed in your technical skills'],
  ['Data structures','Listed in your technical skills'], ['Algorithms','Listed in your technical skills'],
  ['Testing','VersarAI · regression testing with pytest and Hypothesis'], ['AWS','AirMettle · backend integration debugging'],
  ['Accessibility','AirMettle · screen-reader-accessible analytics'], ['Tailwind CSS','Rectavia Studio · storefront UI'],
  ['Backend','FIRST Robotics · rebuilt the scouting backend'], ['AI agents','VersarAI · AI agent evaluation tooling'],
  ['Data analysis','FIRST Robotics · scouting analyses and visualizations'], ['Data visualization','FIRST Robotics · Matplotlib and Plotly'],
  ['Frontend','Rectavia Studio · built a React storefront'], ['Full stack','Listed in your technical skills'],
  ['Git','Listed in your technical skills'], ['GitHub Actions','Listed in your technical skills'],
  ['Playwright','Listed in your technical skills'], ['Go','Listed in your technical skills'], ['Rust','Listed in your technical skills'],
  ['Linux','Listed in your technical skills'], ['Distributed systems','Listed in your technical skills'],
  ['Cloud infrastructure','AirMettle · AWS integration debugging'], ['Kubernetes','Listed in your technical skills'], ['Docker','Listed in your technical skills'],
  ['CI/CD','Listed in your technical skills'], ['Embedded systems','Listed in your technical skills'],
  ['Networking','Listed in your technical skills'], ['Computer vision','Listed in your technical skills'],
  ['Robotics','FIRST Robotics · three seasons of software development'], ['R','Listed in your technical skills'],
  ['PyTorch','Listed in your technical skills'], ['TensorFlow','Listed in your technical skills'], ['Data pipelines','Listed in your technical skills'],
  ['GCP','Listed in your technical skills'], ['Azure','Listed in your technical skills'], ['NoSQL','Listed in your technical skills'],
  ['Spark','Listed in your technical skills'], ['Data engineering','Listed in your technical skills'], ['C','Listed in your technical skills']
];

const SEED_JOBS = [
  {id:'integrate:7681f59b-70c0-414b-96d9-ae8925cc2ed3', board:'integrate', company:'Integrate', title:'Software Engineering Intern', location:'Seattle, WA', mode:'On-site', pay:'$45/hr', kind:'Software engineering', term:'Summer 2027', color:'violet', mark:'i', url:'https://jobs.ashbyhq.com/integrate/7681f59b-70c0-414b-96d9-ae8925cc2ed3', desc:'Build and test software for a platform used to coordinate projects across organizations. The internship runs for 12 weeks in Seattle between June and September. Prior engineering experience is helpful.', requirements:['Experience with React and TypeScript for product development.','Work across frontend and backend code, APIs, and testing.','Tailwind CSS, GitHub Actions, and Playwright are useful.'], skills:['React','TypeScript','Frontend','Backend','Testing','Tailwind CSS','GitHub Actions','Playwright'], check:'Review the posting’s U.S. person requirement before applying.'},
  {id:'qumulo:43855947-3a85-4d1c-8b8e-e0c0ddcaf183', board:'qumulo', company:'Qumulo', title:'Software Development Engineer Intern', location:'Seattle, WA', mode:'Hybrid', kind:'Software engineering', term:'Summer 2027', color:'green', mark:'Q', url:'https://jobs.ashbyhq.com/qumulo/43855947-3a85-4d1c-8b8e-e0c0ddcaf183', desc:'Contribute to a distributed storage engine and the services around it, with mentorship from senior engineers. Interns work on storage and cloud data systems.', requirements:['The storage engine is primarily built with C and Rust.','Projects span distributed systems, networking, and software testing.'], skills:['C','Rust','Distributed systems','Networking','Testing']},
  {id:'moloco:8220100003', board:'moloco', company:'Moloco', title:'Software Engineer Intern', location:'Seattle, WA · Menlo Park, CA', mode:'See posting', kind:'Software engineering', term:'Summer 2027', color:'blue', mark:'m', url:'https://job-boards.greenhouse.io/moloco/jobs/8220100003', desc:'A 12-week U.S. engineering internship with a team building advertising technology powered by machine learning. Active enrollment in a technical degree program is required.', requirements:['Use software engineering skills on product or infrastructure projects.','The role calls for programming and computer science fundamentals.'], skills:['Python','Java','C++','Data structures','Algorithms','Machine learning']},
  {id:'doordashusa:8171041', board:'doordashusa', company:'DoorDash', title:'Software Engineer Intern', location:'Seattle, WA + other offices', mode:'On-site', kind:'Software engineering', term:'Summer 2027', color:'red', mark:'D', url:'https://job-boards.greenhouse.io/doordashusa/jobs/8171041', desc:'Build product features or help scale the delivery marketplace’s infrastructure during a 12-week engineering internship. Seattle is one of the listed office options.', requirements:['Programming fundamentals and experience in a general-purpose language.','Projects may span frontend, mobile, or backend engineering.'], skills:['Python','Java','Data structures','Algorithms','Frontend','Backend'], check:'The posting includes U.S. work authorization requirements.'},
  {id:'Skyband Systems:1e68c6d9-c810-418d-9171-f2a23f013d06', board:'Skyband Systems', company:'Skyband Systems', title:'Software Engineering Intern', location:'Kirkland, WA', mode:'On-site', kind:'Software engineering', term:'Summer 2027', color:'orange', mark:'S', url:'https://jobs.ashbyhq.com/Skyband%20Systems/1e68c6d9-c810-418d-9171-f2a23f013d06', desc:'Work on software for avionics through qualification and manufacturing as part of a small engineering team in Kirkland.', requirements:['The role involves software development and verification around avionics hardware.'], skills:['Embedded systems','Testing']},
  {id:'Superhuman Platform Inc:e6b917b1-325a-47d0-b267-b279b0efdad0', board:'Superhuman Platform Inc', company:'Superhuman', title:'Software Engineering Intern', location:'Seattle, WA + other hubs', mode:'Hybrid', pay:'$50/hr', kind:'Software engineering', term:'Summer 2027', color:'violet', mark:'S', url:'https://jobs.ashbyhq.com/Superhuman%20Platform%20Inc/e6b917b1-325a-47d0-b267-b279b0efdad0', desc:'Work on a software engineering team building productivity products across writing, collaboration, email, and AI. The role lists Seattle as a hybrid hub.', requirements:['The engineering work spans product and platform teams.'], skills:['Frontend','Backend','Testing']},
  {id:'constellationspace:b763d4ba-7b77-479b-89a0-f632d9d02f4a', board:'constellationspace', company:'Constellation Space', title:'Software Engineering Intern', location:'Seattle, WA', mode:'On-site', pay:'$6K–$7K/mo', kind:'Software engineering', term:'Winter / Spring 2027', color:'blue', mark:'C', url:'https://jobs.ashbyhq.com/constellationspace/b763d4ba-7b77-479b-89a0-f632d9d02f4a', desc:'Own a scoped engineering project on ConstellationOS. Possible project areas include backend services, simulation, machine learning, and developer tools.', requirements:['Strong programming in Python, C++, Go, or a similar language.','Relevant coursework or projects in networking or machine learning are helpful.'], skills:['Python','C++','Go','Networking','Machine learning','Backend','Testing','Data pipelines'], check:'Confirm spring availability and the U.S. person requirement in the posting.'}
];

const BOARDS = [
  ['ashby','integrate','Integrate'], ['ashby','qumulo','Qumulo'], ['ashby','Skyband Systems','Skyband Systems'],
  ['ashby','Superhuman Platform Inc','Superhuman'], ['ashby','constellationspace','Constellation Space'],
  ['greenhouse','moloco','Moloco'], ['greenhouse','doordashusa','DoorDash'], ['greenhouse','stripe','Stripe'],
  ['greenhouse','databricks','Databricks'], ['greenhouse','cloudflare','Cloudflare'], ['greenhouse','fivetran','Fivetran'],
  ['greenhouse','remitly','Remitly'], ['greenhouse','figma','Figma'], ['greenhouse','anthropic','Anthropic']
];
