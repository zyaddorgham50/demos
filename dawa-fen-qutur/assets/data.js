/* بيانات «الدوا فين — قطور»
   الأدوية: أسماء تجارية مصرية وموادها الفعالة، مراجعة على دليل الأدوية المصري adwya.org.
   الصيدليات: أسماء وعناوين وأرقام حقيقية في قطور (الغربية) من دليلين عامين:
   دليل عنواني (3enwany.com)، دواء جيت (dawaagate.com) و healtheg.com — الأرشيف تحت في حقل src.
   المخزون بيبدأ فاضي: كل صيدلية بتعلّم اللي عندها بنفسها من لوحة الصيدلي. */

const PHARMACIES = [
  { id: 'p1', name: 'صيدلية الشفاء الجديدة', area: 'شارع الجيش — قطور', open24: true, from: null, to: null, phone: '0402760807', phone2: null, code: '7101', src: 'دواء جيت + healtheg + عنواني' },
  { id: 'p2', name: 'صيدلية عسكر', area: 'مركز قطور', open24: true, from: null, to: null, phone: '0402752008', phone2: null, code: '7102', src: 'دواء جيت' },
  { id: 'p3', name: 'صيدلية د. عبدالفتاح عثمان', area: 'بجوار مستشفى قطور — امتداد شارع الجيش', open24: true, from: null, to: null, phone: '01008600480', phone2: '01008972573', code: '7103', src: 'دواء جيت + Paijes' },
  { id: 'p4', name: 'صيدلية د. سناء أبوعيشة', area: 'شبرا بلولا — قطور', open24: true, from: null, to: null, phone: '0402764627', phone2: null, code: '7104', src: 'دواء جيت' },
  { id: 'p5', name: 'صيدلية د. محمود إبراهيم الحلواني', area: 'مدينة قطور', open24: false, from: '09:00', to: '23:30', phone: '01002223373', phone2: null, code: '7105', src: 'دواء جيت' },
  { id: 'p6', name: 'صيدلية الأمل الجديدة', area: 'خلف صيدناوي — قطور', open24: false, from: null, to: null, phone: '0402760598', phone2: null, code: '7106', src: 'دواء جيت + healtheg + عنواني' },
  { id: 'p7', name: 'صيدلية الحياة الجديدة', area: 'طريق الشين — قطور', open24: false, from: null, to: null, phone: '0402760532', phone2: null, code: '7107', src: 'دواء جيت + healtheg' },
  { id: 'p8', name: 'صيدلية د. أحمد عوض', area: 'قطور البلد', open24: false, from: null, to: null, phone: '0402750990', phone2: '01006150306', code: '7108', src: 'healtheg + دواء جيت' },
  { id: 'p9', name: 'صيدلية الشريف', area: 'شارع الجيش — قطور', open24: false, from: null, to: null, phone: '0402761926', phone2: '01007717515', code: '7109', src: 'healtheg + عنواني' },
  { id: 'p10', name: 'صيدلية المدينة المنورة', area: 'شارع الفرن الآلي — قطور', open24: false, from: null, to: null, phone: '0402760871', phone2: null, code: '7110', src: 'healtheg + عنواني' }
];

const MEDS = [
  { id: 'panadol', ar: 'بنادول', en: 'Panadol 500mg', ing: 'Paracetamol', ingAr: 'باراسيتامول', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'cetal', ar: 'سيتال', en: 'Cetal 500mg', ing: 'Paracetamol', ingAr: 'باراسيتامول', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'doliprane', ar: 'دوليبران', en: 'Doliprane 1000mg', ing: 'Paracetamol', ingAr: 'باراسيتامول', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'cataflam', ar: 'كتافلام', en: 'Cataflam 50mg', ing: 'Diclofenac Potassium', ingAr: 'ديكلوفيناك بوتاسيوم', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'antiflam', ar: 'انتيفلام', en: 'Antiflam 50mg', ing: 'Diclofenac Potassium', ingAr: 'ديكلوفيناك بوتاسيوم', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'rapidus', ar: 'رابيدوس', en: 'Rapidus 50mg', ing: 'Diclofenac Potassium', ingAr: 'ديكلوفيناك بوتاسيوم', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'megafen', ar: 'ميجافين', en: 'Megafen 400mg', ing: 'Ibuprofen', ingAr: 'أيبوبروفين', form: 'أقراص', cat: 'مسكنات وخافضات' },
  { id: 'novabrufen', ar: 'نوفا بروفين', en: 'Nova Brufen 100mg/5ml', ing: 'Ibuprofen', ingAr: 'أيبوبروفين', form: 'شراب', cat: 'مسكنات وخافضات' },
  { id: 'rivo', ar: 'ريفو', en: 'Rivo 75mg', ing: 'Acetylsalicylic Acid', ingAr: 'أسبرين', form: 'أقراص مضغ', cat: 'مسكنات وخافضات' },

  { id: 'augmentin', ar: 'أوجمنتين', en: 'Augmentin 1g', ing: 'Amoxicillin + Clavulanic Acid', ingAr: 'أموكسيسيلين + حمض كلافولانيك', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'hibiotic', ar: 'هايبيوتيك', en: 'Hibiotic 1g', ing: 'Amoxicillin + Clavulanic Acid', ingAr: 'أموكسيسيلين + حمض كلافولانيك', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'curam', ar: 'كيورام', en: 'Curam 1g', ing: 'Amoxicillin + Clavulanic Acid', ingAr: 'أموكسيسيلين + حمض كلافولانيك', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'emox', ar: 'إيموكس', en: 'E-Mox 500mg', ing: 'Amoxicillin', ingAr: 'أموكسيسيلين', form: 'كبسولات', cat: 'مضادات حيوية' },
  { id: 'biomox', ar: 'بيومكس', en: 'Biomox 500mg', ing: 'Amoxicillin', ingAr: 'أموكسيسيلين', form: 'كبسولات', cat: 'مضادات حيوية' },
  { id: 'zithromax', ar: 'زيثروماكس', en: 'Zithromax 250mg', ing: 'Azithromycin', ingAr: 'أزيثرومايسين', form: 'كبسولات', cat: 'مضادات حيوية' },
  { id: 'zithrone', ar: 'زيثرون', en: 'Zithrone 500mg', ing: 'Azithromycin', ingAr: 'أزيثرومايسين', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'zithrocin', ar: 'زيسروسين', en: 'Zithrocin 500mg', ing: 'Azithromycin', ingAr: 'أزيثرومايسين', form: 'كبسولات', cat: 'مضادات حيوية' },
  { id: 'flagyl', ar: 'فلاجيل', en: 'Flagyl 500mg', ing: 'Metronidazole', ingAr: 'ميترونيدازول', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'amrizole', ar: 'أمريزول', en: 'Amrizole 500mg', ing: 'Metronidazole', ingAr: 'ميترونيدازول', form: 'أقراص', cat: 'مضادات حيوية' },
  { id: 'fucidin', ar: 'فيوسيدين', en: 'Fucidin 2%', ing: 'Fusidic Acid', ingAr: 'حمض الفيوسيديك', form: 'مرهم', cat: 'مضادات حيوية' },
  { id: 'fucidicgel', ar: 'فيوسيديك اسيد', en: 'Fucidic Acid 2% gel', ing: 'Fusidic Acid', ingAr: 'حمض الفيوسيديك', form: 'جل', cat: 'مضادات حيوية' },

  { id: 'cetrak', ar: 'سيتراك', en: 'Cetrak 10mg', ing: 'Cetirizine', ingAr: 'سيتيريزين', form: 'أقراص', cat: 'حساسية' },
  { id: 'allercet', ar: 'الليرست', en: 'Allercet', ing: 'Cetirizine + Pseudoephedrine', ingAr: 'سيتيريزين + سودوإيفيدرين', form: 'كبسولات', cat: 'حساسية' },
  { id: 'clearest', ar: 'كليرست', en: 'Clearest', ing: 'Cetirizine + Pseudoephedrine', ingAr: 'سيتيريزين + سودوإيفيدرين', form: 'كبسولات', cat: 'حساسية' },
  { id: 'aller', ar: 'أليير', en: 'Aller 5mg', ing: 'Levocetirizine', ingAr: 'ليفوسيتيريزين', form: 'أقراص', cat: 'حساسية' },
  { id: 'turnalev', ar: 'تورناليف', en: 'Turnalev 5mg', ing: 'Levocetirizine', ingAr: 'ليفوسيتيريزين', form: 'أقراص', cat: 'حساسية' },
  { id: 'levohistam', ar: 'ليفوهيستام', en: 'Levohistam 5mg/10ml', ing: 'Levocetirizine', ingAr: 'ليفوسيتيريزين', form: 'شراب', cat: 'حساسية' },
  { id: 'loratan', ar: 'لوراتان', en: 'Loratan 10mg', ing: 'Loratadine', ingAr: 'لوراتادين', form: 'أقراص', cat: 'حساسية' },
  { id: 'lorined', ar: 'لورين-دي', en: 'Lorine-D', ing: 'Loratadine + Pseudoephedrine', ingAr: 'لوراتادين + سودوإيفيدرين', form: 'كبسولات', cat: 'حساسية' },

  { id: 'concor', ar: 'كونكور', en: 'Concor 10mg', ing: 'Bisoprolol', ingAr: 'بيسوبرولول', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'bisocard', ar: 'بيزوكارد', en: 'Bisocard 5mg', ing: 'Bisoprolol', ingAr: 'بيسوبرولول', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'bistol', ar: 'بيستول', en: 'Bistol 2.5mg', ing: 'Bisoprolol', ingAr: 'بيسوبرولول', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'cardiocid', ar: 'كارديوسيد', en: 'Cardiocid 5/12.5', ing: 'Bisoprolol + Hydrochlorothiazide', ingAr: 'بيسوبرولول + هيدروكلوروثيازيد', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'norvasc', ar: 'نورفاسك', en: 'Norvasc 10mg', ing: 'Amlodipine', ingAr: 'أملوديبين', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'alcapress', ar: 'الكابرس', en: 'Alcapress 5mg', ing: 'Amlodipine', ingAr: 'أملوديبين', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'amilo', ar: 'اميلو', en: 'Amilo 5mg', ing: 'Amlodipine', ingAr: 'أملوديبين', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'cozaar', ar: 'كوزار', en: 'Cozaar 100mg', ing: 'Losartan Potassium', ingAr: 'لوسارتان', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'amosar', ar: 'اموسار', en: 'Amosar 50mg', ing: 'Losartan Potassium', ingAr: 'لوسارتان', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'lasix', ar: 'لازيكس', en: 'Lasix 40mg', ing: 'Furosemide', ingAr: 'فيوروسيميد', form: 'أقراص', cat: 'ضغط وقلب' },
  { id: 'salix', ar: 'ساليكس', en: 'Salix 40mg', ing: 'Furosemide', ingAr: 'فيوروسيميد', form: 'أقراص', cat: 'ضغط وقلب' },

  { id: 'lipitor', ar: 'ليبيتور', en: 'Lipitor 20mg', ing: 'Atorvastatin', ingAr: 'أتورفاستاتين', form: 'أقراص', cat: 'كوليسترول' },
  { id: 'ator', ar: 'اتور', en: 'Ator 20mg', ing: 'Atorvastatin', ingAr: 'أتورفاستاتين', form: 'أقراص', cat: 'كوليسترول' },
  { id: 'lipicol', ar: 'ليبيكول', en: 'Lipicol 10mg', ing: 'Atorvastatin', ingAr: 'أتورفاستاتين', form: 'أقراص', cat: 'كوليسترول' },
  { id: 'anticol', ar: 'انتيكول', en: 'Anticol 10mg', ing: 'Atorvastatin', ingAr: 'أتورفاستاتين', form: 'أقراص', cat: 'كوليسترول' },

  { id: 'glucophage', ar: 'جلوكوفاج', en: 'Glucophage 500mg', ing: 'Metformin Hydrochloride', ingAr: 'ميتفورمين هيدروكلوريد', form: 'أقراص', cat: 'سكر' },
  { id: 'diaphage', ar: 'دايافاج', en: 'Diaphage 500mg', ing: 'Metformin Hydrochloride', ingAr: 'ميتفورمين هيدروكلوريد', form: 'أقراص', cat: 'سكر' },
  { id: 'amophage', ar: 'اموفاج', en: 'Amophage 500mg', ing: 'Metformin', ingAr: 'ميتفورمين', form: 'أقراص', cat: 'سكر' },
  { id: 'diaquit', ar: 'دياكويت', en: 'Diaquit 850mg', ing: 'Metformin Hydrochloride', ingAr: 'ميتفورمين هيدروكلوريد', form: 'أقراص', cat: 'سكر' },
  { id: 'amaryl', ar: 'أماريـل', en: 'Amaryl 2mg', ing: 'Glimepiride', ingAr: 'جليميبيريد', form: 'أقراص', cat: 'سكر' },
  { id: 'glimaryl', ar: 'جليماريل', en: 'Glimaryl 3mg', ing: 'Glimepiride', ingAr: 'جليميبيريد', form: 'أقراص', cat: 'سكر' },
  { id: 'glimepir', ar: 'جليميبر', en: 'Glimepir 3mg', ing: 'Glimepiride', ingAr: 'جليميبيريد', form: 'أقراص', cat: 'سكر' },
  { id: 'januvia', ar: 'جانوفيا', en: 'Januvia 100mg', ing: 'Sitagliptin', ingAr: 'سيتاجليبتين', form: 'أقراص', cat: 'سكر' },

  { id: 'eltroxin', ar: 'التروكسين', en: 'Eltroxin 50mcg', ing: 'Levothyroxine', ingAr: 'ليفوثيروكسين', form: 'أقراص', cat: 'غدة درقية' },
  { id: 'euthyrox', ar: 'يوثيروكس', en: 'Euthyrox 50mcg', ing: 'Levothyroxine', ingAr: 'ليفوثيروكسين', form: 'أقراص', cat: 'غدة درقية' },
  { id: 'thyroxine', ar: 'ثيروكسين', en: 'Thyroxine 100mcg', ing: 'Levothyroxine', ingAr: 'ليفوثيروكسين', form: 'أقراص', cat: 'غدة درقية' },

  { id: 'nexium', ar: 'نيكسيوم', en: 'Nexium 20mg', ing: 'Esomeprazole', ingAr: 'إيزوميبرازول', form: 'أقراص', cat: 'معدة وهضم' },
  { id: 'stomopral', ar: 'ستوموبرال', en: 'Stomopral 40mg', ing: 'Esomeprazole', ingAr: 'إيزوميبرازول', form: 'كبسولات', cat: 'معدة وهضم' },
  { id: 'omepak', ar: 'اوميباك', en: 'Omepak 20mg', ing: 'Omeprazole', ingAr: 'أوميبرازول', form: 'كبسولات', cat: 'معدة وهضم' },
  { id: 'motilium', ar: 'موتيليوم', en: 'Motilium 10mg', ing: 'Domperidone', ingAr: 'دومبيريدون', form: 'أقراص', cat: 'معدة وهضم' },
  { id: 'morlemin', ar: 'مورليمين', en: 'Morlemin 10mg', ing: 'Domperidone', ingAr: 'دومبيريدون', form: 'أقراص', cat: 'معدة وهضم' },
  { id: 'motinorm', ar: 'موتينورم', en: 'Motinorm 125ml', ing: 'Domperidone', ingAr: 'دومبيريدون', form: 'شراب', cat: 'معدة وهضم' },

  { id: 'buscopanplus', ar: 'بوسكوبان بلس', en: 'Buscopan Plus', ing: 'Hyoscine + Paracetamol', ingAr: 'هيوسين + باراسيتامول', form: 'أقراص', cat: 'مغص وإسهال' },
  { id: 'buscamol', ar: 'بوسكامول', en: 'Buscamol', ing: 'Hyoscine + Paracetamol', ingAr: 'هيوسين + باراسيتامول', form: 'أقراص', cat: 'مغص وإسهال' },
  { id: 'buscopancomp', ar: 'بوسكوبان كومبوزيتم', en: 'Buscopan Compositum', ing: 'Dipyrone + Hyoscine', ingAr: 'ديبرون + هيوسين', form: 'أقراص', cat: 'مغص وإسهال' },
  { id: 'imodium', ar: 'إيموديوم', en: 'Imodium Instant', ing: 'Loperamide', ingAr: 'لوبيراميد', form: 'أقراص', cat: 'مغص وإسهال' },
  { id: 'loperasin', ar: 'لوبيراسين', en: 'Loperasin 2mg', ing: 'Loperamide', ingAr: 'لوبيراميد', form: 'كبسولات', cat: 'مغص وإسهال' },
  { id: 'motijust', ar: 'موتيجست', en: 'Motijust 2mg', ing: 'Loperamide', ingAr: 'لوبيراميد', form: 'كبسولات', cat: 'مغص وإسهال' },
  { id: 'acidipan', ar: 'اسيديبان', en: 'Acidipan 180ml', ing: 'Aluminium Hydroxide + Magnesium Hydroxide + Simethicone', ingAr: 'ألومنيوم وماغنيسيوم + سيميثيكون', form: 'معلق', cat: 'معدة وهضم' },

  { id: 'congestal', ar: 'كونجستال', en: 'Congestal 20 tabs', ing: 'Chlorpheniramine + Paracetamol + Pseudoephedrine', ingAr: 'كلورفينيرامين + باراسيتامول + سودوإيفيدرين', form: 'أقراص', cat: 'برد وكحة' },
  { id: 'coldfree', ar: 'كولد فري', en: 'Cold Free', ing: 'Chlorpheniramine + Paracetamol + Pseudoephedrine', ingAr: 'كلورفينيرامين + باراسيتامول + سودوإيفيدرين', form: 'أقراص', cat: 'برد وكحة' },
  { id: 'cetalcold', ar: 'سيتال كولد اند فلو', en: 'Cetal Cold & Flu', ing: 'Chlorpheniramine + Paracetamol + Pseudoephedrine', ingAr: 'كلورفينيرامين + باراسيتامول + سودوإيفيدرين', form: 'أقراص', cat: 'برد وكحة' },
  { id: 'coldstop', ar: 'كولد ستوب ان', en: 'Cold Stop N', ing: 'Chlorpheniramine + Paracetamol + Pseudoephedrine', ingAr: 'كلورفينيرامين + باراسيتامول + سودوإيفيدرين', form: 'أقراص', cat: 'برد وكحة' },
  { id: 'otrivin', ar: 'أوتريفين', en: 'Otrivin 0.1%', ing: 'Xylometazoline', ingAr: 'زايلوميتازولين', form: 'نقط أنف', cat: 'برد وكحة' },
  { id: 'rinex', ar: 'رينكس', en: 'Rinix 0.1%', ing: 'Xylometazoline', ingAr: 'زايلوميتازولين', form: 'نقط أنف', cat: 'برد وكحة' },
  { id: 'nazostop', ar: 'نازوستوب', en: 'Nazostop 0.05%', ing: 'Xylometazoline', ingAr: 'زايلوميتازولين', form: 'نقط أنف أطفال', cat: 'برد وكحة' },

  { id: 'ventolin', ar: 'فينتولين', en: 'Ventolin 2mg', ing: 'Salbutamol', ingAr: 'سالبوتامول', form: 'أقراص', cat: 'صدر وتنفس' },
  { id: 'farcolin', ar: 'فاركولين', en: 'Farcolin 2mg', ing: 'Salbutamol', ingAr: 'سالبوتامول', form: 'أقراص', cat: 'صدر وتنفس' },
  { id: 'activent', ar: 'اكتيفنت', en: 'Activent 8mg SR', ing: 'Salbutamol', ingAr: 'سالبوتامول', form: 'كبسولات', cat: 'صدر وتنفس' },
  { id: 'pulmicort', ar: 'بلميكورت', en: 'Pulmicort 0.5mg/ml', ing: 'Budesonide', ingAr: 'بوديسونيد', form: 'فيال استنشاق', cat: 'صدر وتنفس' },
  { id: 'budecort', ar: 'بوديكورت', en: 'Budecort 200mcg', ing: 'Budesonide', ingAr: 'بوديسونيد', form: 'بخاخ', cat: 'صدر وتنفس' },
  { id: 'rhinocort', ar: 'رينوكورت', en: 'Rhinocort Aqua', ing: 'Budesonide', ingAr: 'بوديسونيد', form: 'بخاخ أنف', cat: 'صدر وتنفس' },
  { id: 'symbicort', ar: 'سيمبيكورت', en: 'Symbicort', ing: 'Budesonide + Formoterol', ingAr: 'بوديسونيد + فورموتيرول', form: 'تربوهيلر', cat: 'صدر وتنفس' },

  { id: 'milga', ar: 'ميلجا أدفانس', en: 'Milga Advance', ing: 'Benfotiamine + Cyanocobalamine + Pyridoxine', ingAr: 'فيتامينات B1 و B12 و B6', form: 'أقراص', cat: 'فيتامينات وحديد' },
  { id: 'ferrol', ar: 'فيرول', en: 'Ferrol', ing: 'Ferrous Fumarate + Folic Acid', ingAr: 'حديد + حمض فوليك', form: 'أقراص', cat: 'فيتامينات وحديد' },
  { id: 'folifer', ar: 'فوليفير', en: 'Folifer', ing: 'Ferrous Fumarate + Folic Acid', ingAr: 'حديد + حمض فوليك', form: 'أقراص', cat: 'فيتامينات وحديد' },
  { id: 'hemacaps', ar: 'هيماكابس', en: 'Hemacaps', ing: 'Ferrous Fumarate + Vitamins', ingAr: 'حديد + فيتامينات', form: 'كبسولات', cat: 'فيتامينات وحديد' },
  { id: 'ferodynal', ar: 'فيروديونال', en: 'Ferodynal', ing: 'Ferrous Glycine Sulphate', ingAr: 'حديد (جليسينات)', form: 'كبسولات', cat: 'فيتامينات وحديد' },
  { id: 'vitacidca', ar: 'فيتاسيد كالسيوم', en: 'Vitacid Calcium', ing: 'Ascorbic Acid + Calcium Carbonate', ingAr: 'فيتامين C + كالسيوم', form: 'أقراص فوارة', cat: 'فيتامينات وحديد' },

  { id: 'lyrica', ar: 'ليريكا', en: 'Lyrica 75mg', ing: 'Pregabalin', ingAr: 'بريجابالين', form: 'كبسولات', cat: 'أعصاب' },
  { id: 'nervatica', ar: 'نيرفاتيكا', en: 'Nervatica 150mg', ing: 'Pregabalin', ingAr: 'بريجابالين', form: 'كبسولات', cat: 'أعصاب' },
  { id: 'xelsa', ar: 'اكسيلسا', en: 'Xelsa 10mg', ing: 'Escitalopram', ingAr: 'إسيتالوبرام', form: 'أقراص', cat: 'أعصاب' },
  { id: 'citapronex', ar: 'سيتابرونكس', en: 'Citapronex 10mg', ing: 'Escitalopram', ingAr: 'إسيتالوبرام', form: 'أقراص', cat: 'أعصاب' },

  { id: 'lamisil', ar: 'لاميزيل', en: 'Lamisil 1% cream', ing: 'Terbinafine', ingAr: 'تيربينافين', form: 'كريم', cat: 'جلد وفطريات' },
  { id: 'lamifen', ar: 'لاميفين', en: 'Lamifen 250mg', ing: 'Terbinafine', ingAr: 'تيربينافين', form: 'أقراص', cat: 'جلد وفطريات' },
  { id: 'terbin', ar: 'تيربين', en: 'Terbin 1% spray', ing: 'Terbinafine', ingAr: 'تيربينافين', form: 'بخاخ', cat: 'جلد وفطريات' },
  { id: 'betavalc', ar: 'بيتافال سي', en: 'Betaval C', ing: 'Betamethasone + Clioquinol', ingAr: 'بيتاميثازون + كلوكينول', form: 'كريم', cat: 'جلد وفطريات' },
  { id: 'diprosalic', ar: 'ديبروساليك', en: 'Diprosalic', ing: 'Betamethasone + Salicylic Acid', ingAr: 'بيتاميثازون + حمض الساليسيليك', form: 'مرهم', cat: 'جلد وفطريات' }
];
