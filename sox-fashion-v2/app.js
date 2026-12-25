/* SOX — calm editorial store (demo) */
'use strict';

/* ---------------- data ---------------- */
const PHONES = ['01006154743', '01039973902'];
const FREE_SHIP = 2000;

const PRODUCTS = [
  { id:'white-shirt', cat:'men', price:649, img:'img/p-white-shirt.jpg', badge:'new',
    ar:'قميص كتان أبيض', en:'White Linen Shirt',
    dar:'قميص كتان بقصة واسعة، خفيف على الجسم وبيعدي مع أي بنطلون. القطعة اللي بتتلبس في كل مناسبة.', den:'Relaxed linen shirt, light on the body and easy with any trouser. The piece you reach for every time.',
    sizes:['S','M','L','XL','2XL'], out:['2XL'], colors:['#f4f0e8','#d9d2c4','#2a2823'] },
  { id:'tee', cat:'men', price:349, img:'img/p-tee.jpg',
    ar:'تيشيرت قطن بيسيك', en:'Basic Cotton Tee',
    dar:'قطن مصري ١٠٠٪، رقبة دائرية مش بتتمط، ومقاسه مظبوط مش واسع ولا ضيق.', den:'100% Egyptian cotton, a collar that keeps its shape, and a fit that sits just right.',
    sizes:['S','M','L','XL','2XL'], out:[], colors:['#efe9de','#1f1d19','#8a7a63'] },
  { id:'knit', cat:'men', price:599, was:799, img:'img/p-knit.jpg', badge:'sale',
    ar:'بلوفر تريكو', en:'Knit Sweater',
    dar:'تريكو دافي بألوان هادية، يتلبس لوحده أو تحت جاكيت من غير ما يتكتل.', den:'A warm knit in quiet tones. Wears well on its own or under a jacket without bulk.',
    sizes:['S','M','L','XL'], out:[], colors:['#d8c7ae','#9aa39a','#4a4038'] },
  { id:'coat', cat:'men', price:1250, img:'img/p-coat.jpg',
    ar:'جاكيت شتوي', en:'Winter Jacket',
    dar:'جاكيت بقماش تقيل وكتف مظبوط، بيدفي من غير شكل منفوخ.', den:'A heavier jacket with a clean shoulder. Warm without looking padded.',
    sizes:['M','L','XL','2XL'], out:['M'], colors:['#b6a488','#3b3630'] },
  { id:'jeans', cat:'men', price:549, img:'img/p-jeans.jpg',
    ar:'بنطلون جينز', en:'Denim Jeans',
    dar:'جينز دنيم متوسط الوزن، قصة مستقيمة، وبيطول مع الاستخدام بشكل حلو.', den:'Mid-weight denim with a straight leg. It softens and settles with wear.',
    sizes:['30','32','34','36','38'], out:[], colors:['#3f5570','#23262c'] },

  { id:'suit', cat:'men', price:1450, img:'img/p-suit.jpg', badge:'new',
    ar:'بليزر صوف', en:'Wool Blazer',
    dar:'بليزر صوف بقصة مستقيمة وكتف مظبوط، بيتلبس على قميص أو تيشيرت من غير ما يبان رسمي زيادة.', den:'A wool blazer with a clean shoulder and a straight cut. Wears over a shirt or a tee without feeling formal.',
    sizes:['S','M','L','XL','2XL'], out:['S'], colors:['#3b3b3d','#5a5751','#23262c'] },
  { id:'oxford', cat:'men', price:720, img:'img/p-oxford.jpg', badge:'new',
    ar:'قميص أوكسفورد', en:'Oxford Shirt',
    dar:'قميص أوكسفورد قطن بجيب وياقة ثابتة، بيتلبس مفتوح أو مقفول ومش بيتكرمش بسرعة.', den:'A cotton oxford with a chest pocket and a collar that holds. Worn open or buttoned, and it takes a day without creasing.',
    sizes:['S','M','L','XL','2XL'], out:[], colors:['#9db6cd','#f2efe7','#3a4a5c'] },
  { id:'trousers', cat:'men', price:640, img:'img/p-trousers.jpg',
    ar:'بنطلون قماش', en:'Pleated Trousers',
    dar:'بنطلون صوف بكسرات وقصة واسعة من عند الرجل، مريح في القعدة وشكله نضيف.', den:'Pleated wool trousers with a wide leg. Easy to sit in, and still sharp.',
    sizes:['30','32','34','36','38'], out:['36'], colors:['#b3a189','#6b6357','#2b2a27'] },
  { id:'overcoat', cat:'men', price:1850, img:'img/p-overcoat.jpg',
    ar:'بالطو صوف', en:'Wool Overcoat',
    dar:'بالطو صوف طويل بقماش هيرنجبون، بيدفي بجد وبيقع على الجسم من غير ما يبقى تقيل.', den:'A long herringbone wool coat. Properly warm, and it falls straight instead of weighing you down.',
    sizes:['M','L','XL','2XL'], out:['XL'], colors:['#3f403c','#6d6a62'] },

  { id:'kids-set', cat:'kids', price:320, img:'img/p-kids.jpg',
    ar:'طقم أطفال مقلم', en:'Striped Kids Set',
    dar:'طقم قطن لطفل من ٦ شهور لـ ٨ سنين، بيتحمل الغسيل المتكرر.', den:'A cotton set for 6 months to 8 years that survives the wash again and again.',
    sizes:['6-12م','1-2س','3-4س','5-6س','7-8س'], out:[], colors:['#e8e2d6','#9fb4c4'] },
  { id:'kids-collection', cat:'kids', price:285, img:'img/p-kids2.jpg',
    ar:'هدوم أطفال', en:'Kids Collection',
    dar:'قطع صغيرة بتتباع لوحدها أو طقم — قطن وألوان بتوسع العين.', den:'Small pieces sold alone or as a set. Cotton, and colours that feel easy.',
    sizes:['1-2س','3-4س','5-6س'], out:['5-6س'], colors:['#f0e6d8','#cfd8d4','#e3c9c1'] },

  { id:'scarf', cat:'acc', price:450, img:'img/p-scarf-m.jpg',
    ar:'كوفية صوف', en:'Wool Scarf',
    dar:'كوفية صوف بشراشيب، دافية من غير ما تبقى تخينة، وبتقفل أي جاكيت.', den:'A fringed wool scarf. Warm without bulk, and it finishes any jacket.',
    sizes:['مقاس واحد','One size'], out:[], colors:['#3a3d42','#5a5148','#8a6b4a'] }
];

const CATS = ['all','men','kids','acc'];
const GOVS = [
  ['القاهرة','Cairo'],['الجيزة','Giza'],['الإسكندرية','Alexandria'],['الدقهلية','Dakahlia'],['البحر الأحمر','Red Sea'],
  ['البحيرة','Beheira'],['الفيوم','Fayoum'],['الغربية','Gharbia'],['الإسماعيلية','Ismailia'],['المنوفية','Menoufia'],
  ['المنيا','Minya'],['القليوبية','Qalyubia'],['الوادي الجديد','New Valley'],['السويس','Suez'],['أسوان','Aswan'],
  ['أسيوط','Assiut'],['بني سويف','Beni Suef'],['بورسعيد','Port Said'],['دمياط','Damietta'],['الشرقية','Sharqia'],
  ['جنوب سيناء','South Sinai'],['كفر الشيخ','Kafr El Sheikh'],['مطروح','Matrouh'],['الأقصر','Luxor'],['قنا','Qena'],
  ['شمال سيناء','North Sinai'],['سوهاج','Sohag']
];

/* ---------------- i18n ---------------- */
const I18N = {
  announce:['شحن لكل مصر · دفع عند الاستلام','Nationwide shipping · Cash on delivery'],
  announceR:['٣ فروع في طنطا · خدمة العملاء','Three branches in Tanta ·'],
  brandSub:['سوكس · طنطا','Sox · Tanta'],
  navShop:['المتجر','Shop'], navStory:['الحكاية','Story'], navBranches:['الفروع','Branches'],
  navFaq:['أسئلة','FAQ'], navContact:['تواصل','Contact'], navLook:['لوك بوك','Lookbook'],
  heroEyebrow:['تشكيلة ٢٠٢٦ · طنطا','Collection 2026 · Tanta'],
  heroL1:['هدوم هادية،','Quiet clothes,'], heroL2:['بتتعاش مرة ورا مرة.','worn again and again.'],
  heroLede:['SOX براند ملابس في طنطا، بثلاث فروع، وبيشحن لكل مكان في مصر. اختار القطعة والمقاس، وطلبك يوصل لحد باب البيت بدفع عند الاستلام.',
    'SOX is a clothing brand in Tanta with three branches, shipping anywhere in Egypt. Pick the piece and the size, and it arrives at your door, paid on delivery.'],
  heroCta1:['اتفرج على الكولكشن','See the collection'], heroCta2:['كلمنا','Call us'],
  metaBranches:['فروع في طنطا','branches in Tanta'], metaGovs:['محافظة بنشحن لها','governorates shipped to'], metaCod:['دفع عند الاستلام','cash on delivery'],
  heroCap:['صورة توضيحية','Illustrative image'], heroTag:['قطع رجالي وأطفال',"Men's and kids' pieces"],
  mq1:['شحن لكل مصر','Shipping across Egypt'], mq2:['دفع عند الاستلام','Cash on delivery'],
  mq3:['٣ فروع في طنطا','Three branches in Tanta'], mq4:['رجالي وأطفال','Men and kids'],
  storyEyebrow:['الحكاية','The story'],
  storyP1:['بدأنا في يوليو ٢٠٢٦ بفرع واحد.','We started in July 2026 with one branch.'],
  storyP2:['النهارده ٣ فروع في طنطا،','Today, three branches in Tanta,'],
  storyP3:['وبنشحن لكل مصر.','and we ship across Egypt.'],
  storyP4:['الفكرة بسيطة: لبس نضيف، سعره معقول، وتجربة شراء محترمة من أول رسالة لآخر طلب.',
    'The idea is simple: clean clothes, a fair price, and a buying experience worth repeating.'],
  storyA:['تلات فروع','Three branches'], storyAd:['حسان بن ثابت · مستشفى رمضان · شارع الجندي — كلهم في طنطا.','Hassan Ibn Thabet · Ramdan Hospital · El Gendy Street — all in Tanta.'],
  storyB:['رجالي وأطفال','Men and kids'], storyBd:['قسم رجالي كبير وقسم أطفال، وتشكيلة إكسسوارات.','A full floor for men, a kids corner, and a small accessories line.'],
  storyC:['عروض مستمرة','Offers all season'], storyCd:['٢ بواحد وخصم لحد ٧٠٪ على قطع مختارة، بتتعلن أول بأول على الصفحة.','Two-for-one and up to 70% off on selected pieces, announced on our page.'],
  lookEyebrow:['لوك بوك','Lookbook'], lookTitle:['من غير مجهود','Without trying too hard'],
  look1:['داخل الفرع','In store'], look1s:['رفوف مرتبة، وإضاءة هادية','Tidy rails, quiet light'],
  look2:['قمصان','Shirts'], look2s:['كتان وأوكسفورد بقصة مريحة','Linen and oxford, cut easy'],
  look3:['جاكيتات','Jackets'], look3s:['صوف وتويد بيدفي بجد','Wool and tweed that actually warm'],
  look4:['ركن الهدوم','The rail'], look4s:['قطع قطنية بسيطة','Simple cotton pieces'],
  look5:['شتوي','Winter'], look5s:['تريكو دافي بألوان هادية','Warm knits in quiet tones'],
  shopEyebrow:['المتجر','Shop'], shopTitle:['الكولكشن','The collection'],
  shopNote:['الأسعار تقديرية للعرض، والمقاسات والألوان بتتأكد مع الفرع قبل الشحن.','Prices are estimates for this demo. Sizes and colours are confirmed with the branch before shipping.'],
  catAll:['الكل','All'], catMen:['رجالي','Men'], catKids:['أطفال','Kids'], catAcc:['إكسسوارات','Accessories'],
  searchPh:['دوّر على قطعة…','Search a piece…'],
  sortFeat:['الترتيب المقترح','Featured'], sortLow:['الأرخص أولاً','Price: low to high'],
  sortHigh:['الأغلى أولاً','Price: high to low'], sortName:['الاسم','Name'],
  emptyTxt:['مفيش نتايج للبحث ده. جرّب كلمة تانية أو شوف الكل.','No matches. Try another word, or browse everything.'],
  atelierEyebrow:['ليه SOX','Why SOX'], atelierTitle:['التفاصيل هي الفرق','The details are the difference'],
  atelierLede:['بنختار القطعة اللي تلبسها أكتر من مرة، وبتفضل شبه جديدة. مش بنجري ورا الترند، بنجري ورا حاجة تعيش معاك.',
    'We pick the piece you will wear more than once, and that still looks new. We are not chasing trends; we are chasing something that lasts.'],
  atelierCap:['صورة توضيحية','Illustrative image'],
  feat1:['خامات مريحة','Comfortable fabrics'], feat1d:['قطن وتريكو بيتحمل الغسيل واللبس اليومي.','Cotton and knits that take washing and daily wear.'],
  feat2:['مقاسات لكل جسم','Sizes that fit'], feat2d:['من S لـ 2XL، ومقاسات أطفال بالسنين.','S to 2XL, and kids sizes by age.'],
  feat3:['طلب من البيت','Order from home'], feat3d:['اختار وابعت الطلب، وإحنا نكلمك نأكد المقاس والعنوان.','Pick your pieces and order. We call to confirm size and address.'],
  feat4:['تغليف نضيف','Clean packing'], feat4d:['الطلب بيوصلك مغلف، وجاهز يتلبس أو يتهادى.','Your order arrives wrapped, ready to wear or to give.'],
  revEyebrow:['كلام الناس','Word of mouth'], revTitle:['آراء العملاء','What customers say'],
  rev1:['"طلبت تيشيرتات لولادي، وصلوا في يومين والمقاس زي ما قلت بالظبط. تعاملهم محترم جدًا على التليفون."',
    '"I ordered tees for my boys. They arrived in two days, exactly the size I asked for. Very kind on the phone."'],
  rev1n:['منى ع.','Mona A.'], rev1c:['طنطا · عميلة','Tanta · customer'],
  rev2:['"أحسن حاجة إن الواحد يلاقي مقاسه. دخلت فرع حسان بن ثابت ولقيت اللي عايزه في أول دقيقة."',
    '"The best part is finding your size. I walked into the Hassan Ibn Thabet branch and had it in a minute."'],
  rev2n:['أحمد ص.','Ahmed S.'], rev2c:['المحلة · عميل','Mahalla · customer'],
  rev3:['"الجاكيت الصوف وزنه حلو وتقيل بمعنى محترم، مش خفيف ولا بيكلكع. لبسته طول الشتا ولسه شكله جديد."',
    '"The wool jacket has real weight, not flimsy at all. I wore it all winter and it still looks new."'],
  rev3n:['محمود ع.','Mahmoud A.'], rev3c:['طنطا · عميل','Tanta · customer'],
  revNote:['آراء توضيحية للعرض التجريبي.','Sample reviews for this demo.'],
  brEyebrow:['الفروع','Branches'], brTitle:['تلات فروع في طنطا','Three branches in Tanta'],
  brNote:['المواعيد من صفحة البراند — الأفضل تتأكد بالتليفون قبل ما تروح.','Hours from the brand page. Best to call before you go.'],
  br1:['فرع حسان بن ثابت','Hassan Ibn Thabet'], br1d:['شارع حسان بن ثابت مع ممتاز غرابة، بجوار ميسي — طنطا','Hassan Ibn Thabet St. at Momtaz Ghoraba, next to Macy — Tanta'],
  br2:['فرع مستشفى رمضان','Ramdan Hospital branch'], br2d:['شارع مستشفى رمضان مع حسان بن ثابت — طنطا','Ramdan Hospital St. at Hassan Ibn Thabet — Tanta'],
  br3:['فرع شارع الجندي','El Gendy Street branch'], br3d:['شارع الجندي مع ممتاز غرابة، بجوار بويكا — طنطا','El Gendy St. at Momtaz Ghoraba, next to Boyka — Tanta'],
  mapLink:['الخريطة','Map'], brPhone:['أرقام البراند','Brand numbers'],
  faqEyebrow:['أسئلة متكررة','FAQ'], faqTitle:['قبل ما تسأل','Before you ask'],
  faqSide:['مش لاقي إجابتك؟ كلمنا على 0100 615 4743 وإحنا نساعدك.','Missing an answer? Call 0100 615 4743 and we will help.'],
  q1:['الشحن بيوصل في كام يوم؟','How long does delivery take?'],
  a1:['داخل طنطا من يوم ليومين، وباقي المحافظات من ٢ لـ ٤ أيام عمل. بنكلمك نأكد الطلب قبل الشحن.','One to two days inside Tanta, two to four working days elsewhere. We call to confirm before shipping.'],
  q2:['الدفع إزاي؟','How do I pay?'],
  a2:['دفع عند الاستلام. بتدفع للمندوب لما الطلب يوصلك وتشوفه.','Cash on delivery. You pay the courier when the order reaches you.'],
  q3:['لو المقاس مش مظبوط؟','What if the size is wrong?'],
  a3:['كلمنا في نفس اليوم وقولنا، وبنستبدل المقاس من الفرع أو بالمندوب حسب المحافظة.','Call us the same day. We swap the size at the branch or with the courier, depending on the governorate.'],
  q4:['في مقاسات كبيرة؟','Are there larger sizes?'],
  a4:['أغلب الموديلات بتنزل لحد 2XL، ومقاسات الأطفال بالسنين. دليل المقاسات موجود في صفحة كل قطعة.','Most styles run up to 2XL, and kids sizes go by age. The size guide sits on every product.'],
  q5:['أقدر أستلم من الفرع؟','Can I collect from a branch?'],
  a5:['أيوه. اختار "استلام من الفرع" في الطلب، وحدد الفرع، وإحنا نجهزه ونكلمك.','Yes. Choose pick-up from a branch at checkout, and we prepare it and call you.'],
  ctEyebrow:['تواصل','Contact'], ctTitle:['خلينا نكلم بعض','Let us talk'],
  ctLede:['للطلبات والاستفسارات، التليفون أسرع طريقة. ولو عندك سؤال عن مقاس أو متاح في أي فرع، اسأل براحتك.',
    'For orders and questions, the phone is fastest. Ask us anything about sizes or which branch has a piece.'],
  ctCall:['اتصال','Call'], ctCall2:['اتصال','Call'], ctFb:['فيسبوك','Facebook'],
  newsT:['عايز تعرف الجديد الأول؟','Hear about new pieces first?'],
  newsS:['سيب رقمك أو إيميلك، ونبعتلك التشكيلات الجديدة والعروض.','Leave your number or email and we will send new drops and offers.'],
  newsPh:['01xxxxxxxxx أو name@mail.com','01xxxxxxxxx or name@mail.com'],
  newsBtn:['اشترك','Subscribe'], newsOk:['تمام، سجلناك. (نموذج تجريبي)','Done, you are on the list. (Demo form)'],
  footNote:['نسخة تجريبية (ديمو) اتعملت لـ SOX Fashion — الصور توضيحية، الأسعار تقديرية، والطلب شكلي ومش بيتبعت لأي مكان.',
    'Demo build for SOX Fashion. Photos are illustrative, prices are estimates, and orders are not sent anywhere.'],
  cartTitle:['السلة','Bag'], subtotal:['الإجمالي','Total'],
  cartNote:['الشحن بيتحدد حسب المحافظة، والدفع عند الاستلام.','Shipping depends on the governorate. Cash on delivery.'],
  checkout:['كمّل الطلب','Checkout'], keepShopping:['كمّل تسوق','Keep shopping'], wishTitle:['المفضلة','Wishlist'],
  illus:['صورة توضيحية','Illustrative image'], egp:['ج.م','EGP'], estPrice:['سعر تقديري','estimated'],
  size:['المقاس','Size'], sizeGuide:['دليل المقاسات','Size guide'], color:['اللون','Colour'], qty:['الكمية','Quantity'],
  addCart:['أضف للسلة','Add to bag'], pvNote:['الطلب بيتم بالتليفون أو رسالة على الصفحة لحد ما الشحن يتفعّل.','Orders are taken by phone or page message for now.'],
  sizeSub:['المقاسات بالسنتيمتر — الصدر / الطول. لو بين مقاسين خد الأكبر.','Measurements in cm — chest / length. Between two sizes, take the larger.'],
  sizeCol1:['المقاس','Size'], sizeCol2:['الصدر','Chest'], sizeCol3:['الطول','Length'], sizeCol4:['الوزن المناسب','Fits weight'],
  sizeFoot:['القياسات تقريبية للعرض التجريبي.','Approximate measurements for this demo.'],
  orderTitle:['بيانات الطلب','Your details'], orderSub:['اكتب بياناتك، وإحنا نكلمك نأكد الطلب. (نموذج تجريبي — مفيش حاجة بتتبعت)','Fill this in and we will call to confirm. (Demo form — nothing is sent)'],
  fName:['الاسم','Name'], fPhone:['التليفون','Phone'], fGov:['المحافظة','Governorate'], fAddr:['العنوان بالتفصيل','Address'], fNote:['ملاحظة (اختياري)','Note (optional)'],
  shipDel:['شحن للعنوان','Ship to my address'], shipPick:['استلام من الفرع','Pick up from branch'],
  osItems:['القطع','Items'], osTotal:['الإجمالي','Total'], osShip:['الشحن','Shipping'], osShipVal:['يتحدد بالتليفون','Confirmed by phone'],
  orderErr:['لازم تكتب الاسم والتليفون والعنوان.','Name, phone and address are required.'],
  orderSend:['أكّد الطلب','Place order'],
  doneT:['وصلنا طلبك','Order received'], doneD:['ده رقم الطلب بتاعك، وهنكلمك على الرقم اللي كتبته نأكد المقاس والعنوان.','Here is your order number. We will call the number you gave to confirm size and address.'],
  doneDemo:['نسخة تجريبية — الطلب مش بيوصل لأي حد فعلياً.','Demo build — the order does not reach anyone.'],
  doneBtn:['تمام','Done'],
  toastAdded:['اتضافت للسلة','Added to bag'], toastWish:['اتضافت للمفضلة','Saved to wishlist'], toastUnwish:['اتشالت من المفضلة','Removed from wishlist'],
  toastCopied:['ملخص الطلب اتنسخ','Order summary copied'],
  cartEmpty:['السلة فاضية','Your bag is empty'], cartEmptyS:['لسه ماختارتش حاجة. الكولكشن مستنيك.','Nothing picked yet. The collection is waiting.'],
  wishEmpty:['المفضلة فاضية','No saved pieces'], wishEmptyS:['دوس على القلب في أي قطعة تحبها.','Tap the heart on anything you like.'],
  browseBtn:['اتفرج على الكولكشن','Browse the collection'],
  freeLeft:['باقي {n} للشحن المجاني','{n} more for free shipping'], freeGot:['شحن مجاني (عرض تجريبي)','Free shipping (demo offer)'],
  copyOrder:['انسخ ملخص الطلب','Copy order summary'], orCall:['أو كلمنا','Or call us'],
  shipToBranch:['الاستلام من الفرع: حسان بن ثابت','Pick-up: Hassan Ibn Thabet branch'],
  newBadge:['جديد','New'], saleBadge:['خصم','Sale'],
  oneSize:['مقاس واحد','One size'],
  bandEyebrow:['الشتوي','Winter'], bandTitle:['القطع اللي بتفضل معاك','The pieces that stay with you'], bandCta:['شوف الكولكشن','See the collection']
};

/* ---------------- state ---------------- */
const store = {
  get(k, d){ try { const v = localStorage.getItem('sox.'+k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('sox.'+k, JSON.stringify(v)); } catch(e){} }
};
let lang = store.get('lang', 'ar');
let theme = store.get('theme', 'light');
let cart = store.get('cart', []);
let wish = store.get('wish', []);
let filter = 'all';
let query = '';
let sortBy = 'feat';
let pvState = { id:null, size:null, color:null, qty:1 };

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const t = k => { const e = I18N[k]; return e ? (lang === 'ar' ? e[0] : e[1]) : k; };
const money = n => n.toLocaleString('en-US');
const prod = id => PRODUCTS.find(p => p.id === id);
const nm = p => lang === 'ar' ? p.ar : p.en;
const ds = p => lang === 'ar' ? p.dar : p.den;
const catName = c => t('cat' + c.charAt(0).toUpperCase() + c.slice(1));

/* ---------------- i18n apply ---------------- */
function applyLang(){
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $('#langLabel').textContent = lang === 'ar' ? 'EN' : 'ع';
  if ($('#metaN1')) $('#metaN1').textContent = lang === 'ar' ? '٣' : '3';
  if ($('#metaN2')) $('#metaN2').textContent = lang === 'ar' ? '٢٧' : '27';
  renderGrid(); renderCart(); renderWish(); buildGovs(); syncOrderSummary();
  if ($('#pModal').classList.contains('open')) openProduct(pvState.id, true);
  store.set('lang', lang);
}

function applyTheme(){
  document.documentElement.dataset.theme = theme;
  $('#themeBtn').setAttribute('aria-pressed', theme === 'dark');
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#141310' : '#f7f4ee');
  store.set('theme', theme);
}

/* ---------------- grid ---------------- */
function visible(){
  let list = PRODUCTS.filter(p => filter === 'all' || p.cat === filter);
  if (query.trim()){
    const q = query.trim().toLowerCase();
    list = list.filter(p => (p.ar + ' ' + p.en + ' ' + p.cat).toLowerCase().includes(q));
  }
  if (sortBy === 'low') list = list.slice().sort((a,b) => a.price - b.price);
  if (sortBy === 'high') list = list.slice().sort((a,b) => b.price - a.price);
  if (sortBy === 'name') list = list.slice().sort((a,b) => nm(a).localeCompare(nm(b), lang === 'ar' ? 'ar' : 'en'));
  return list;
}

function cardHTML(p, i){
  const saved = wish.includes(p.id);
  const badge = p.badge === 'new' ? `<span class="p-badge">${t('newBadge')}</span>`
    : p.badge === 'sale' ? `<span class="p-badge off">${t('saleBadge')}</span>` : '';
  const sizesTxt = p.sizes.length > 3 ? p.sizes.slice(0,3).join(' · ') + ' +' + (p.sizes.length - 3) : p.sizes.join(' · ');
  return `<article class="p-card" data-id="${p.id}" style="animation-delay:${Math.min(i*55,420)}ms">
    <div class="p-media">
      <img src="${p.img}" alt="${nm(p)}" loading="lazy" width="1100" height="1375">
      ${badge}
      <button class="p-heart${saved?' on':''}" type="button" data-heart="${p.id}" aria-label="${t('wishTitle')}" aria-pressed="${saved}">
        <svg viewBox="0 0 24 24"><path d="M12 20s-7.3-4.5-7.3-9.4A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.3 3c0 4.9-7.3 9.4-7.3 9.4z"/></svg>
      </button>
      <button class="p-quick" type="button" data-quick="${p.id}">${lang === 'ar' ? 'نظرة سريعة' : 'Quick view'}</button>
    </div>
    <div class="p-info">
      <div class="p-top"><h3 class="p-name">${nm(p)}</h3><span class="p-price">${p.was ? `<s style="opacity:.45;margin-inline-end:6px">${money(p.was)}</s>` : ''}${money(p.price)}<small>${t('egp')}</small></span></div>
      <div class="p-sub"><span>${sizesTxt}</span><i></i><span>${catName(p.cat)}</span></div>
    </div>
  </article>`;
}

function renderGrid(){
  const list = visible();
  $('#grid').innerHTML = list.map(cardHTML).join('');
  $('#empty').hidden = list.length > 0;
}

/* ---------------- product modal ---------------- */
function openProduct(id, keep){
  const p = prod(id); if (!p) return;
  if (!keep){ pvState = { id, size: p.sizes.find(s => !p.out.includes(s)) || p.sizes[0], color: p.colors[0], qty: 1 }; }
  pvState.id = id;
  $('#pvImg').src = p.img;
  $('#pvImg').alt = nm(p);
  $('#pvCat').textContent = catName(p.cat);
  $('#pvName').textContent = nm(p);
  $('#pvPrice').innerHTML = `${p.was ? `<s class="was">${money(p.was)}</s>` : ''}<span>${money(p.price)}</span>`;
  $('#pvDesc').textContent = ds(p);
  $('#pvSizes').innerHTML = p.sizes.map(s => {
    const out = p.out.includes(s);
    return `<button class="sz${s===pvState.size?' on':''}${out?' off':''}" type="button" data-size="${s}" ${out?'disabled':''}>${s}</button>`;
  }).join('');
  $('#pvColors').innerHTML = p.colors.map(c =>
    `<button class="cl${c===pvState.color?' on':''}" type="button" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  $('#pvQty').querySelector('span').textContent = pvState.qty;
  openModal('#pModal');
}

/* ---------------- cart ---------------- */
function cartCount(){ return cart.reduce((n,l) => n + l.qty, 0); }
function cartTotal(){ return cart.reduce((n,l) => n + prod(l.id).price * l.qty, 0); }
function saveCart(){ store.set('cart', cart); paintCounts(); }
function paintCounts(){
  const c = cartCount(), w = wish.length;
  $('#cartCount').textContent = c; $('#cartCount').hidden = c === 0;
  $('#wishCount').textContent = w; $('#wishCount').hidden = w === 0;
}
function addToCart(id, size, color, qty){
  const line = cart.find(l => l.id === id && l.size === size && l.color === color);
  if (line) line.qty += qty; else cart.push({ id, size, color, qty });
  saveCart(); renderCart(); toast(t('toastAdded'));
}
function renderCart(){
  const body = $('#cartBody'), foot = $('#cartFoot');
  if (!cart.length){
    body.innerHTML = `<div class="dr-empty"><b>${t('cartEmpty')}</b><span>${t('cartEmptyS')}</span><button class="link-quiet" data-goto="#shop">${t('browseBtn')}</button></div>`;
    foot.style.display = 'none';
  } else {
    foot.style.display = '';
    body.innerHTML = cart.map((l, i) => {
      const p = prod(l.id);
      return `<div class="ci">
        <img src="${p.img}" alt="${nm(p)}">
        <div class="ci-body">
          <div class="ci-name">${nm(p)}</div>
          <div class="ci-meta">${l.size} · <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${l.color};vertical-align:middle;border:1px solid rgba(0,0,0,.12)"></span></div>
          <div class="ci-row">
            <div class="stepper" data-line="${i}"><button type="button" data-step="-1">−</button><span>${l.qty}</span><button type="button" data-step="1">+</button></div>
            <span class="ci-price">${money(p.price * l.qty)} <small style="font-family:var(--sans);font-size:10px;color:var(--mut)">${t('egp')}</small></span>
          </div>
          <button class="ci-del" type="button" data-del="${i}">${lang === 'ar' ? 'شيل' : 'Remove'}</button>
        </div>
      </div>`;
    }).join('');
    const total = cartTotal();
    $('#cartTotal').innerHTML = `${money(total)} <small style="font-family:var(--sans);font-size:11px;color:var(--mut)">${t('egp')}</small>`;
    const left = FREE_SHIP - total;
    $('#shipTxt').textContent = left > 0 ? t('freeLeft').replace('{n}', money(left) + ' ' + t('egp')) : t('freeGot');
    $('#shipFill').style.width = Math.min(100, total / FREE_SHIP * 100) + '%';
  }
  paintCounts(); syncOrderSummary();
}

/* ---------------- wishlist ---------------- */
function renderWish(){
  const body = $('#wishBody');
  if (!wish.length){
    body.innerHTML = `<div class="dr-empty"><b>${t('wishEmpty')}</b><span>${t('wishEmptyS')}</span><button class="link-quiet" data-goto="#shop">${t('browseBtn')}</button></div>`;
    return;
  }
  body.innerHTML = wish.map(id => {
    const p = prod(id);
    return `<div class="ci">
      <img src="${p.img}" alt="${nm(p)}">
      <div class="ci-body">
        <div class="ci-name">${nm(p)}</div>
        <div class="ci-meta">${catName(p.cat)} · ${money(p.price)} ${t('egp')}</div>
        <div class="ci-row"><button class="link-quiet" type="button" data-wish-add="${p.id}" style="font-size:12px">${lang === 'ar' ? 'اعرض القطعة' : 'View piece'}</button>
        <button class="ci-del" type="button" data-wish-del="${p.id}">${lang === 'ar' ? 'شيل' : 'Remove'}</button></div>
      </div>
    </div>`;
  }).join('');
}

/* ---------------- order ---------------- */
function buildGovs(){
  const sel = $('#govSel'); if (!sel) return;
  const cur = sel.value;
  sel.innerHTML = GOVS.map(([ar, en]) => `<option value="${ar}">${lang === 'ar' ? ar : en}</option>`).join('');
  if (cur) sel.value = cur;
}
function syncOrderSummary(){
  if (!$('#osCount')) return;
  $('#osCount').textContent = cartCount();
  $('#osTotal').innerHTML = `${money(cartTotal())} ${t('egp')}`;
}
function orderText(){
  const lines = cart.map(l => `• ${nm(prod(l.id))} — ${l.size} × ${l.qty} = ${money(prod(l.id).price * l.qty)} ${t('egp')}`);
  return (lang === 'ar' ? 'طلب من موقع SOX\n' : 'SOX order\n') + lines.join('\n') + `\n${t('subtotal')}: ${money(cartTotal())} ${t('egp')}`;
}

/* ---------------- overlays ---------------- */
let openCount = 0;
function lockScroll(on){
  openCount = Math.max(0, openCount + (on ? 1 : -1));
  document.body.style.overflow = openCount ? 'hidden' : '';
}
function openModal(sel){
  const m = $(sel);
  m.classList.add('open'); m.setAttribute('aria-hidden','false');
  $('#scrim').classList.add('on'); lockScroll(true);
}
function closeModal(sel){
  const m = $(sel);
  if (!m.classList.contains('open')) return;
  m.classList.remove('open'); m.setAttribute('aria-hidden','true');
  if (!$$('.modal.open').length && !$$('.drawer.open').length){ $('#scrim').classList.remove('on'); lockScroll(false); }
}
function openDrawer(sel){
  $(sel).classList.add('open'); $(sel).setAttribute('aria-hidden','false');
  $('#scrim').classList.add('on'); lockScroll(true);
}
function closeDrawer(sel){
  const d = $(sel);
  if (!d.classList.contains('open')) return;
  d.classList.remove('open'); d.setAttribute('aria-hidden','true');
  if (!$$('.modal.open').length && !$$('.drawer.open').length){ $('#scrim').classList.remove('on'); lockScroll(false); }
}
function closeAll(){
  $$('.modal.open').forEach(m => { m.classList.remove('open'); m.setAttribute('aria-hidden','true'); });
  $$('.drawer.open').forEach(d => { d.classList.remove('open'); d.setAttribute('aria-hidden','true'); });
  $('#scrim').classList.remove('on'); openCount = 0; document.body.style.overflow = '';
  closeMenu();
}
let toastTimer;
function toast(msg){
  const el = $('#toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}

/* ---------------- menu ---------------- */
function openMenu(){
  $('#menu').classList.add('open'); $('#menu').setAttribute('aria-hidden','false');
  $('#menuBtn').setAttribute('aria-expanded','true');
  $$('#menu .menu-in a').forEach((a, i) => a.style.transitionDelay = (60 + i * 45) + 'ms');
  lockScroll(true);
}
function closeMenu(){
  const m = $('#menu'); if (!m.classList.contains('open')) return;
  m.classList.remove('open'); m.setAttribute('aria-hidden','true');
  $('#menuBtn').setAttribute('aria-expanded','false');
  lockScroll(false);
}

/* ---------------- reveal ---------------- */
function initReveal(){
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold:.14, rootMargin:'0px 0px -8% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  const story = $('#storyText');
  if (story){
    const spans = $$('span', story);
    const so = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting){
          spans.forEach((s, i) => setTimeout(() => s.classList.add('in'), 140 + i * 190));
          so.disconnect();
        }
      });
    }, { threshold:.35 });
    so.observe(story);
  }
}

/* ---------------- events ---------------- */
function wire(){
  $('#langBtn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); });
  $('#themeBtn').addEventListener('click', () => { theme = theme === 'dark' ? 'light' : 'dark'; applyTheme(); });
  $('#cartBtn').addEventListener('click', () => openDrawer('#cartDrawer'));
  $('#cartClose').addEventListener('click', () => closeDrawer('#cartDrawer'));
  $('#keepShopping').addEventListener('click', () => closeDrawer('#cartDrawer'));
  $('#wishBtn').addEventListener('click', () => { renderWish(); openDrawer('#wishDrawer'); });
  $('#wishClose').addEventListener('click', () => closeDrawer('#wishDrawer'));
  $('#scrim').addEventListener('click', closeAll);
  $('#menuBtn').addEventListener('click', () => $('#menu').classList.contains('open') ? closeMenu() : openMenu());
  $$('#menu a').forEach(a => a.addEventListener('click', closeMenu));
  $('#pClose').addEventListener('click', () => closeModal('#pModal'));
  $('#lookClose').addEventListener('click', () => closeModal('#lookModal'));
  $('#lookTrack').addEventListener('click', e => {
    const fig = e.target.closest('.look-card'); if (!fig) return;
    const img = fig.querySelector('img');
    $('#lookImg').src = img.getAttribute('src');
    $('#lookImg').alt = img.alt;
    $('#lookCap').textContent = fig.querySelector('b').textContent + ' — ' + fig.querySelector('span').textContent;
    openModal('#lookModal');
  });
  $('#sizeBtn').addEventListener('click', () => openModal('#sizeModal'));
  $('#sizeClose').addEventListener('click', () => closeModal('#sizeModal'));
  $('#orderClose').addEventListener('click', () => closeModal('#orderModal'));
  $('#doneClose').addEventListener('click', () => { closeModal('#orderModal'); });

  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) closeModal('#' + m.id); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

  /* tabs + search + sort */
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    filter = b.dataset.cat;
    $$('.tab').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    renderGrid();
  });
  let searchTimer;
  $('#search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { query = e.target.value; renderGrid(); }, 120);
  });
  $('#sort').addEventListener('change', e => { sortBy = e.target.value; renderGrid(); });

  /* grid interactions */
  $('#grid').addEventListener('click', e => {
    const heart = e.target.closest('[data-heart]');
    if (heart){ toggleWish(heart.dataset.heart); return; }
    const quick = e.target.closest('[data-quick]');
    if (quick){ openProduct(quick.dataset.quick); return; }
    const card = e.target.closest('.p-card');
    if (card) openProduct(card.dataset.id);
  });

  /* product modal */
  $('#pvSizes').addEventListener('click', e => {
    const b = e.target.closest('.sz'); if (!b || b.disabled) return;
    pvState.size = b.dataset.size;
    $$('#pvSizes .sz').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#pvColors').addEventListener('click', e => {
    const b = e.target.closest('.cl'); if (!b) return;
    pvState.color = b.dataset.color;
    $$('#pvColors .cl').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#pvQty').addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    pvState.qty = Math.max(1, Math.min(9, pvState.qty + Number(b.dataset.step)));
    $('#pvQty').querySelector('span').textContent = pvState.qty;
  });
  $('#pvAdd').addEventListener('click', () => {
    addToCart(pvState.id, pvState.size, pvState.color, pvState.qty);
    closeModal('#pModal'); openDrawer('#cartDrawer');
  });

  /* cart */
  $('#cartBody').addEventListener('click', e => {
    const st = e.target.closest('[data-step]');
    if (st){
      const i = Number(st.closest('[data-line]').dataset.line);
      cart[i].qty = Math.max(1, cart[i].qty + Number(st.dataset.step));
      saveCart(); renderCart(); return;
    }
    const del = e.target.closest('[data-del]');
    if (del){ cart.splice(Number(del.dataset.del), 1); saveCart(); renderCart(); return; }
    const go = e.target.closest('[data-goto]');
    if (go){ closeDrawer('#cartDrawer'); document.querySelector(go.dataset.goto).scrollIntoView({ behavior:'smooth' }); }
  });
  $('#wishBody').addEventListener('click', e => {
    const del = e.target.closest('[data-wish-del]');
    if (del){ toggleWish(del.dataset.wishDel); return; }
    const add = e.target.closest('[data-wish-add]');
    if (add){ closeDrawer('#wishDrawer'); setTimeout(() => openProduct(add.dataset.wishAdd), 260); }
  });

  /* checkout */
  $('#checkoutBtn').addEventListener('click', () => {
    if (!cart.length) return;
    syncOrderSummary(); buildGovs();
    closeDrawer('#cartDrawer');
    openModal('#orderModal');
  });

  /* order form */
  $('#orderForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    const ok = f.name.value.trim().length > 1 && f.phone.value.trim().length > 8 && f.addr.value.trim().length > 4;
    $('#orderErr').hidden = ok;
    if (!ok) return;
    const no = 'SOX-' + String(Math.floor(1000 + Math.random() * 8999));
    $('#doneNo').textContent = '#' + no;
    $('#orderFormWrap').hidden = true; $('#orderDone').hidden = false;
    cart = []; saveCart(); renderCart();
  });
  $('#copyOrder').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(orderText()); toast(t('toastCopied')); }
    catch(e){ toast(orderText().split('\n').slice(0,3).join(' · ')); }
  });

  /* newsletter */
  $('#newsForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#newsInput').value.trim();
    if (v.length < 5) return;
    $('#newsOk').hidden = false; $('#newsInput').value = '';
  });

  /* faq */
  $('#faqList').addEventListener('click', e => {
    const q = e.target.closest('.qa-q'); if (!q) return;
    const item = q.closest('.qa');
    const isOpen = item.classList.contains('open');
    $$('#faqList .qa').forEach(x => { x.classList.remove('open'); x.querySelector('.qa-q').setAttribute('aria-expanded','false'); x.querySelector('.qa-a').style.maxHeight = '0px'; });
    if (!isOpen){
      item.classList.add('open'); q.setAttribute('aria-expanded','true');
      const a = item.querySelector('.qa-a'); a.style.maxHeight = a.scrollHeight + 'px';
    }
  });

  /* lookbook arrows */
  const track = $('#lookTrack');
  const step = () => Math.min(track.clientWidth * .8, 420);
  $('#lookNext').addEventListener('click', () => track.scrollBy({ left: step(), behavior:'smooth' }));
  $('#lookPrev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior:'smooth' }));

  /* scroll bits */
  const onScroll = () => {
    const h = document.documentElement;
    const p = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    $('#progress').firstElementChild.style.transform = `scaleX(${Math.min(1, p)})`;
    $('#header').classList.toggle('scrolled', h.scrollTop > 12);
    $('#toTop').classList.toggle('on', h.scrollTop > 700);
  };
  window.addEventListener('scroll', onScroll, { passive:true });

  /* gentle parallax on the two editorial images */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce){
    const px = [[$('.hero-media img'), 26], [$('.atelier-media img'), 34]];
    let raf = null;
    const move = () => {
      raf = null;
      px.forEach(([el, amt]) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.setProperty('--py', (p * amt).toFixed(2) + 'px');
      });
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(move); }, { passive:true });
    move();
  }
  onScroll();
  $('#toTop').addEventListener('click', () => window.scrollTo({ top:0, behavior:'smooth' }));
}

function toggleWish(id){
  const i = wish.indexOf(id);
  if (i >= 0){ wish.splice(i,1); toast(t('toastUnwish')); } else { wish.push(id); toast(t('toastWish')); }
  store.set('wish', wish); renderWish(); renderGrid(); paintCounts();
}

/* ---------------- init ---------------- */
applyTheme();
applyLang();
buildGovs();
renderGrid(); renderCart(); renderWish(); paintCounts();
wire();
initReveal();
