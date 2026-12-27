export type Grade = '10' | '11'
type SubjectDetails = {name: string, mark: string, topic: string}
type Question = {
  question: string, answers: string[], correct: number, explanation: string
}
export type Practice = SubjectDetails & Question & {more?: Question[]}
type SubjectGroup = {
  label: string, cards: Practice[],
  listed?: string[], listTitle?: string, source?: string
}

export const cbseCurriculum = 'https://cbseacademic.nic.in/curriculum_2027.html';
const cbseSkills = {
  10: 'https://cbseacademic.nic.in/web_material/Curriculum26/SkillSubjects_Sec2023X.pdf',
  11: 'https://cbseacademic.nic.in/web_material/Curriculum24/SkillSubjects_SrSec2023.pdf',
};

function sample(name: string, mark: string, topic: string, question: string, answers: string[], correct: number, explanation: string, ...more: Question[]): Practice {
  return {name, mark, topic, question, answers, correct, explanation, more};
}

const english10 = sample('English', 'Aa', 'Reading between the lines',
  '“The room fell silent as Isha unfolded the letter.” What does the silence suggest?',
  ['Everyone had left', 'The letter drew everyone’s attention', 'Isha could not read the letter'], 1,
  '“Fell silent” describes a change in the room just as Isha opens the letter. The timing hints that people are waiting to hear what it says.',
          {question: '“Isha read the first line twice, then broke into a grin.” What is most likely?',
           answers: ['She lost the letter', 'She disliked the news', 'The news pleased her'], correct: 2, explanation: 'A grin suggests delight. Reading twice alone would leave her reaction unclear.'});

const hindi10 = sample('Hindi', 'अ', 'मुहावरे',
  '“मैच के आख़िरी मिनट में सभी ने दाँतों तले उँगली दबा ली।” इस मुहावरे का अर्थ क्या है?',
  ['बहुत थक जाना', 'अचानक नाराज़ हो जाना', 'बहुत हैरान हो जाना'], 2,
  '“दाँतों तले उँगली दबाना” का अर्थ है बहुत हैरान होना। यहाँ मैच में कुछ अप्रत्याशित हुआ।',
          {question: '“इतने कठिन सवाल हल करना उसके बाएँ हाथ का खेल है।” इसका क्या अर्थ है?',
           answers: ['वह केवल खेलती है', 'उसके लिए यह आसान है', 'वह बाएँ हाथ से लिखती है'], correct: 1, explanation: '“बाएँ हाथ का खेल” ऐसे काम को कहते हैं जिसे कोई बड़ी आसानी से कर लेता है।'});

const languages10 = [
  'Arabic', 'Assamese', 'Bahasa Melayu', 'Bengali', 'Bhoti', 'Bhutia', 'Bodo', 'French', 'German',
  'Gujarati', 'Gurung', 'Japanese', 'Kannada', 'Kashmiri', 'Kokborok', 'Lepcha', 'Limboo',
  'Malayalam', 'Manipuri', 'Marathi', 'Mizo', 'Nepali', 'Odia', 'Persian', 'Punjabi', 'Rai',
  'Russian', 'Sanskrit (including Communicative)', 'Sherpa', 'Sindhi', 'Spanish', 'Tamil',
  'Tamang', 'Tangkhul', 'Telugu (AP and Telangana)', 'Thai', 'Tibetan', 'Urdu (A and B)',
];

const languages11 = [
  'Arabic', 'Assamese', 'Bengali', 'Bhoti', 'Bhutia', 'Bodo', 'French', 'German', 'Gujarati',
  'Japanese', 'Kannada', 'Kashmiri', 'Kokborok', 'Lepcha', 'Limboo', 'Malayalam', 'Manipuri',
  'Marathi', 'Mizo', 'Nepali', 'Odia', 'Persian', 'Punjabi', 'Russian', 'Sanskrit (Core and Elective)',
  'Sindhi', 'Spanish', 'Tamil', 'Tangkhul', 'Telugu (AP and Telangana)', 'Tibetan', 'Urdu (Core and Elective)',
];

const musicSubjects = [
  'Carnatic Music (vocal, melodic and percussion)', 'Hindustani Music (vocal, melodic and percussion)',
];

const skills10 = [
  'Retail', 'Security', 'Automotive', 'Introduction to Financial Markets', 'Introduction to Tourism',
  'Beauty & Wellness', 'Agriculture', 'Food Production', 'Front Office Operations', 'Banking & Insurance',
  'Marketing & Sales', 'Health Care', 'Apparel', 'Multimedia', 'Multi-Skill Foundation',
  'Physical Activity Trainer', 'Data Science', 'Electronics & Hardware',
  'Foundation Skills for Sciences (Pharmaceutical & Biotechnology)', 'Design Thinking & Innovation',
];

const skills11 = [
  'Retail', 'Information Technology', 'Web Application', 'Automotive', 'Financial Markets Management',
  'Tourism', 'Beauty & Wellness', 'Agriculture', 'Food Production', 'Front Office Operations', 'Banking',
  'Marketing', 'Health Care', 'Insurance', 'Horticulture', 'Typography & Computer Applications',
  'Geospatial Technology', 'Electrical Technology', 'Electronic Technology', 'Multimedia',
  'Taxation', 'Cost Accounting', 'Office Procedures & Practices', 'Shorthand (English)', 'Shorthand (Hindi)',
  'Air Conditioning & Refrigeration', 'Medical Diagnostics', 'Textile Design', 'Design', 'Salesmanship',
  'Business Administration', 'Food, Nutrition & Dietetics', 'Mass Media Studies', 'Library & Information Science',
  'Fashion Studies', 'Yoga', 'Early Childhood Care & Education', 'Physical Activity Trainer',
  'Land Transportation Associate', 'Electronics & Hardware', 'Design Thinking & Innovation',
];

export const subjectCatalog: Record<Grade, SubjectGroup[]> = {
  10: [
    {
      label: 'Core subjects', cards: [
        sample('Mathematics', 'x²', 'Quadratic equations',
          'Which pair of numbers gives the roots of x² − 5x + 6 = 0?',
          ['2 and 3', '1 and 6', '−2 and −3'], 0,
          'The factors are (x − 2) and (x − 3). Either factor equals zero at its corresponding root.',
          {question: 'Which equation has roots 2 and −3?',
           answers: ['x² + x − 6 = 0', 'x² − x − 6 = 0', 'x² + x + 6 = 0'], correct: 0, explanation: 'Use a factor for each root. Expanding (x − 2)(x + 3) gives x² + x − 6.'}),
        english10,
        sample('Science', 'Ω', 'Electric circuits',
          'A 6 V battery drives a current of 2 A through a resistor. What is its resistance?',
          ['12 Ω', '3 Ω', '4 Ω'], 1, 'Ohm’s law gives R = V/I. Dividing 6 V by 2 A gives 3 Ω.',
          {question: 'The same resistor stays at the same temperature. What current flows at 12 V?',
           answers: ['1 A', '2 A', '4 A'], correct: 2, explanation: 'The resistance stays at 3 Ω. Doubling the voltage doubles the current to 4 A.'}),
        sample('Social Science', '⌘', 'Sharing power',
          'A constitution divides responsibilities between national and state governments. What principle does this illustrate?',
          ['A one-party system', 'Direct democracy', 'Federalism'], 2,
          'A federal system divides authority across levels of government. Each level can exercise powers assigned to it by the constitution.',
          {question: 'Which example shows power shared across branches of government?',
           answers: ['A court reviews a law passed by Parliament', 'A state creates a new district', 'A village holds a fair'], correct: 0, explanation: 'The judiciary can review laws passed by the legislature. This helps one branch check another.'}),
        hindi10,
      ],
    },
    {
      label: 'Languages', cards: [english10, hindi10], listed: languages10,
      listTitle: 'More language options',
    },
    {
      label: 'Other electives', cards: [
        sample('Computer Applications', '</>', 'Writing accessible web pages',
          'A photo is the only place a page shows how a school ramp is laid out. What helps a screen-reader user understand it?',
          ['A file name', 'Useful alternative text', 'A brighter border'], 1,
          'Alternative text communicates the information the photo contributes. A meaningful description helps visitors who cannot see the image.'),
        sample('Elements of Business', '↗', 'Who sells to whom?',
          'A shop buys 100 notebooks from a wholesaler and sells them individually to students. What is the shop’s role?',
          ['Retailer', 'Manufacturer', 'Importer'], 0,
          'A retailer sells to final customers. The wholesaler commonly supplies stock to retailers in larger quantities.'),
        sample('Bookkeeping & Accountancy', '₹', 'Assets in a small business',
          'A business buys a computer for cash. Which two assets change?',
          ['Computer and a bank loan', 'Cash and owner’s capital', 'Cash and computer equipment'], 2,
          'The computer equipment increases and cash decreases. A cash purchase of equipment exchanges one asset for another.'),
        sample('Home Science', '⌂', 'Planning household resources',
          'You have two hours and three tasks. What helps you decide what to do first?',
          ['Rank tasks by urgency and importance', 'Start all three at once', 'Ignore how long each task takes'], 0,
          'Prioritising and estimating time helps you allocate limited resources to the tasks that matter most.'),
        sample('Painting', '◩', 'Light and dark',
          'Which drawing choice makes a flat circle look more like a sphere?',
          ['Give every part the same value', 'Blend gradually from light to shadow', 'Use a darker outline only'], 1,
          'A smooth change in value can suggest the way light falls across a curved surface.'),
      ],
      listed: [...musicSubjects, 'National Cadet Corps', 'Health and Physical Education', 'Work Experience', 'Art Education'],
      listTitle: 'Other subjects and school activities',
    },
    {
      label: 'Skill subjects', source: cbseSkills[10],
      cards: [
        sample('Information Technology', '▦', 'Reading a spreadsheet',
          'Which formula adds the values in cells B2 through B5?',
          ['=COUNT(B2:B5)', '=SUM(B2:B5)', '=MAX(B2:B5)'], 1,
          'SUM adds numeric values in the range. COUNT counts numeric cells, and MAX returns the largest value.'),
        sample('Artificial Intelligence', '⊙', 'Why training data matters',
          'A fruit classifier trained only on yellow mangoes misclassifies green mangoes. What is a helpful first change?',
          ['Use only sharper photos of yellow mangoes', 'Rename the green fruits', 'Include labelled examples of green mangoes'], 2,
          'Training examples should represent the kinds of inputs a model will see. Green mangoes give it evidence of more variation within the mango class.'),
      ],
      listed: skills10,
      listTitle: 'More skill subjects',
    },
  ],
  11: [
    {
      label: 'Science, maths & tech', cards: [
        sample('Physics', '↗', 'Distance and displacement',
          'A runner goes 3 m east and then 4 m north. What is the magnitude of the displacement?',
          ['7 m', '5 m', '1 m'], 1,
          'The east and north movements form the legs of a right triangle. The straight-line displacement is √(3² + 4²) = 5 m.',
          {question: 'The runner heads straight back to the start. What is the total distance covered on all three legs?',
           answers: ['0 m', '7 m', '12 m'], correct: 2, explanation: 'The return path is 5 m. The total distance is 3 + 4 + 5 = 12 m, even though the final displacement is zero.'}),
        sample('Chemistry', 'H₂O', 'The mole concept',
          'Approximately how much does 0.5 mol of water weigh?',
          ['9 g', '18 g', '36 g'], 0,
          'Water has a molar mass of about 18 g/mol. Multiplying by 0.5 mol gives about 9 g.',
          {question: 'How many moles are in 36 g of water?',
           answers: ['0.5 mol', '2 mol', '18 mol'], correct: 1, explanation: 'Divide the mass by the molar mass. 36 g divided by 18 g/mol gives 2 mol.'}),
        sample('Biology', '◉', 'Cells and organelles',
          'Which structure encloses the DNA of the nucleus in a eukaryotic cell?',
          ['Ribosome', 'Cell wall', 'Nuclear envelope'], 2,
          'The nuclear envelope is the double membrane surrounding the nucleus. Its pores regulate exchange with the cytoplasm.',
          {question: 'Which structures assemble proteins from amino acids?',
           answers: ['Ribosomes', 'Nuclear pores', 'Cell walls'], correct: 0, explanation: 'Ribosomes read messenger RNA and join amino acids in the specified order.'}),
        sample('Mathematics', 'f(x)', 'Functions and domain',
          'Which real input is excluded from f(x) = 1/(x − 2)?',
          ['0', '2', '−2'], 1,
          'At x = 2 the denominator is zero, so the expression is undefined.',
          {question: 'What is the domain of g(x) = √(x − 2) over the real numbers?',
           answers: ['x > 2', 'x ≠ 2', 'x ≥ 2'], correct: 2, explanation: 'The expression under the square root must be nonnegative. Zero is allowed, so 2 is included.'}),
        sample('Applied Mathematics', '%', 'Interest over time',
          'What is the simple interest on ₹2,000 at 5% per year for two years?',
          ['₹200', '₹100', '₹205'], 0,
          'Simple interest uses the original principal each year. Here it is ₹2,000 × 0.05 × 2 = ₹200.'),
        sample('Computer Science', '</>', 'Following a Python loop',
          'In Python, what values does range(3) produce in a loop?',
          ['1, 2, 3', '0, 1, 2, 3', '0, 1, 2'], 2,
          'With one argument, range starts at zero and stops before the argument. So it gives 0, 1 and 2.'),
        sample('Informatics Practices', '▦', 'Choosing a table key',
          'Which field makes the best primary key in a student table?',
          ['A unique student ID', 'First name', 'Class number'], 0,
          'A primary key uniquely identifies each row. First names and class numbers can be shared by many students.'),
        sample('Biotechnology', '≋', 'Reading DNA base pairs',
          'Which DNA base normally pairs with cytosine?',
          ['Adenine', 'Guanine', 'Thymine'], 1,
          'In DNA, cytosine pairs with guanine, and adenine pairs with thymine.'),
        sample('Engineering Graphics', '◇', 'Orthographic projection',
          'Which view shows the width and depth of a rectangular block?',
          ['Top view', 'Front view', 'Side view'], 0,
          'Looking from above shows the footprint of the block. The top view shows width and depth.'),
      ],
    },
    {
      label: 'Commerce', cards: [
        sample('Accountancy', '₹', 'The accounting equation',
          'A business receives ₹10,000 as a bank loan. What changes immediately?',
          ['Assets and liabilities rise', 'Assets and expenses rise', 'Owner’s equity and revenue rise'], 0,
          'Cash increases assets. The obligation to repay the loan increases liabilities by the same amount.'),
        sample('Business Studies', '↗', 'Making and distributing goods',
          'A company turns cotton into fabric. What sector is this activity part of?',
          ['Primary', 'Secondary', 'Tertiary'], 1,
          'The secondary sector processes raw materials into products. Growing cotton is primary activity, and selling fabric is a service.'),
        sample('Economics', '%', 'Opportunity cost',
          'You can spend an evening tutoring for ₹500 or attend a free concert. If you choose the concert, what is your opportunity cost?',
          ['The ticket price', 'Nothing, because the concert is free', 'The ₹500 you could have earned tutoring'], 2,
          'Opportunity cost is the value of the best alternative you give up. It can exist even when you pay nothing for your chosen activity.'),
        sample('Entrepreneurship', '⊕', 'Testing a business idea',
          'Before printing 500 study planners, what helps test demand?',
          ['Show a sample and ask for preorders', 'Rent a bigger office', 'Pick five colours for the cover'], 0,
          'A sample and real preorders test whether customers want the product before you commit to a large production run.'),
      ],
    },
    {
      label: 'Humanities', cards: [
        sample('History', '◷', 'Working with primary sources',
          'Which is a primary source for studying workers’ experiences in a mill in 1890?',
          ['A textbook published today', 'A diary kept by a mill worker in 1890', 'A modern film set in 1890'], 1,
          'The diary comes from a participant during the period being studied. Historians can read it alongside other evidence to test its account.'),
        sample('Geography', '◎', 'Map scale',
          'At a map scale of 1:50,000, what does 2 cm on the map represent on the ground?',
          ['100 m', '10 km', '1 km'], 2,
          '2 cm × 50,000 = 100,000 cm. There are 100,000 centimetres in one kilometre.'),
        sample('Political Science', '⌘', 'The purpose of a constitution',
          'What does a constitution typically do?',
          ['Sets powers and limits for government institutions', 'Chooses winners for future elections', 'Sets the prices of everyday goods'], 0,
          'A constitution establishes the structure of government and sets limits on the exercise of power.'),
        sample('Psychology', '⊙', 'Correlation and causation',
          'Two activities happen together more often than expected. What can you conclude from this alone?',
          ['One activity definitely caused the other', 'The activities are associated', 'A third factor cannot be involved'], 1,
          'A relationship between variables tells you that they vary together. More evidence is needed to test a cause or rule out other factors.'),
        sample('Sociology', '⌂', 'How norms are learned',
          'A child learns the rules of taking turns by playing with friends. What is this an example of?',
          ['Socialisation', 'Urbanisation', 'Migration'], 0,
          'Socialisation is how people learn norms and ways of interacting through groups such as families, schools and peers.'),
        sample('Legal Studies', '§', 'Evidence and inference',
          'A report says a library door was locked at 9 a.m. Which claim follows from that evidence alone?',
          ['It was locked all day', 'Nobody entered the building', 'It was locked at 9 a.m.'], 2,
          'The observation establishes a condition at a particular time. Claims about the rest of the day require additional evidence.'),
      ],
      listed: ['Knowledge Traditions and Practices of India', 'General Studies'],
      listTitle: 'Related subjects',
    },
    {
      label: 'Languages', cards: [
        sample('English', 'Aa', 'Imagery in prose',
          '“The train stitched a silver line through the valley.” Which technique is at work?',
          ['Metaphor', 'Direct quotation', 'Literal description'], 0,
          'The train’s path is described as a line being stitched. The comparison makes the scene vivid without claiming that sewing is literally happening.'),
        sample('Hindi', 'अ', 'काव्य में उपमा',
          '“उसका चेहरा चाँद-सा चमक रहा था।” इस पंक्ति में कौन-सा अलंकार है?',
          ['अनुप्रास', 'उपमा', 'यमक'], 1,
          '“सा” शब्द चेहरे की चमक की तुलना चाँद से करता है। ऐसी स्पष्ट तुलना को उपमा कहते हैं।'),
      ],
      listed: languages11,
      listTitle: 'More language options',
    },
    {
      label: 'Arts & other electives', cards: [
        sample('Fine Arts', '◩', 'Contrast in composition',
          'How could you draw attention to a small object in an otherwise dark picture?',
          ['Make every object the same gray', 'Crop the small object out', 'Give the small object a much lighter value'], 2,
          'Value contrast makes an element stand out against its surroundings. A bright object on a dark field can become a focal point.'),
        sample('Dance', '♫', 'Levels of movement',
          'Which sequence explores low, middle and high levels?',
          ['Crouch, stand, then jump', 'Turn left, right, then left', 'Step forward three times at the same height'], 0,
          'Levels describe where the body is vertically. A crouch, standing position and jump use different levels.'),
        sample('Physical Education', '◈', 'Planning a warm-up',
          'Before a sprint session, which sequence makes sense?',
          ['Stand still, then sprint at top speed', 'Start with easy movement and build up gradually', 'Run at top speed before warming up'], 1,
          'A progressive warm-up lets you rehearse the movements and build toward the intensity of the main session.'),
        sample('Home Science', '⌂', 'Planning for a household',
          'A household needs to buy staples and has a fixed budget. Which planning tool helps first?',
          ['A list of essentials with estimated costs', 'A list based only on package colours', 'A list with quantities left blank'], 0,
          'Quantities and estimated prices let you compare expected spending with the available budget before shopping.'),
      ],
      listed: [...musicSubjects, 'National Cadet Corps', 'Health and Physical Education', 'Work Experience'],
      listTitle: 'Other subjects and school activities',
    },
    {
      label: 'Skill subjects', source: cbseSkills[11],
      cards: [
        sample('Artificial Intelligence', '⊙', 'Testing a model',
          'Which set is best for an honest final check of a model?',
          ['The examples used for training', 'New examples the model has not seen', 'Only the examples it already gets right'], 1,
          'A separate test set estimates how well the model works on new data. Training examples can make performance look better than it is.'),
        sample('Data Science', '▦', 'Outliers and the median',
          'The values are 3, 4, 4, 6 and 100. Which statistic better reflects a typical value here?',
          ['Maximum', 'Mean', 'Median'], 2,
          'The median is 4. The outlier 100 pulls the mean up but does not change the middle value in the sorted list.'),
      ],
      listed: skills11,
      listTitle: 'More skill subjects',
    },
  ],
};
