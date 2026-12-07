/*
 * Jingles' joke book. To add a category, add one object to THING_CATEGORIES (a wrong gift she might name)
 * or CHAT_CATEGORIES (small talk): an id, the trigger words or phrases, and four or more [mood, text] lines.
 * Slots you can use inside any line: {name} (her name), {guess} and {Guess} (her guess, quoted back).
 */
(function () {
    "use strict";

    const DEFAULT_NAME = "Mom";
    const COY_CHANCE = 0.25;
    const TIME_JAB_CHANCE = 0.125;
    const LONG_GUESS_LENGTH = 140;
    const QUOTED_GUESS_LIMIT = 40;
    const SHORT_GUESS_WORDS = 3;
    const MOODS = ["laugh", "mock", "no", "maybe", "suspicious", "sweet", "hint"];

    /* ------------------------------------------------------------------
     * Wrong gifts. Every line here may deny the thing she named, so only
     * list things that are definitely not under the tree.
     * standsAlone: answers with its own lines even when the rest of the
     * guess is on the k2 list (see below). Use it for places and events.
     * ------------------------------------------------------------------ */
    const THING_CATEGORIES = [
        {
            id: "cleaning",
            words: [
                "vacuum", "vaccum", "vacum", "vacuum cleaner", "roomba", "robot vacuum", "dyson", "hoover",
                "bissell", "shop vac", "mop", "broom", "swiffer", "dustpan", "duster", "steam cleaner",
                "carpet cleaner", "washing machine", "washer", "dryer", "dishwasher", "ironing board", "an iron",
                "laundry basket", "cleaning supplies", "sponge", "feather duster", "dust buster", "dustbuster"
            ],
            lines: [
                ["mock", "A vacuum. Who gives their mother a vacuum? Who raised these people? Oh. Right."],
                ["laugh", "HA! 'Merry Christmas, here's a chore.' No."],
                ["no", "No. And if it were, I would have reported it to the North Pole myself."],
                ["mock", "You think someone gift-wrapped housework and built a countdown for it? {name}. Please."],
                ["no", "It is not a cleaning appliance. They were raised better than that. By you. So, no."],
                ["laugh", "Hahaha. The last person who gave a vacuum for Christmas is still on the naughty list."],
                ["mock", "If it were a vacuum, I'd be helping you guess, so you could get a head start on being mad."],
                ["no", "Nope. Nothing with a hose, attachments, or a warranty card. Have a little faith."],
                ["mock", "Bold of you to assume anyone here wants to skip Christmas dinner. No cleaning supplies."],
                ["laugh", "Ha! Imagine the look you'd give them. I'm imagining it. I'm scared. No."]
            ]
        },
        {
            id: "pets",
            words: [
                "puppy", "dog", "doggy", "kitten", "cat", "kitty", "pet", "pony", "horse", "bunny", "rabbit",
                "hamster", "parrot", "parakeet", "goldfish", "turtle", "golden retriever", "retriever", "labrador",
                "doodle", "goldendoodle", "poodle", "corgi", "dachshund", "beagle", "bulldog", "guinea pig", "goat",
                "llama", "alpaca", "donkey", "lizard", "ferret", "hedgehog", "unicorn", "dinosaur", "monkey",
                "penguin"
            ],
            lines: [
                ["laugh", "Ha! And who would be walking it at six in the morning? Exactly. No."],
                ["no", "Nothing with a tail. I checked the box for air holes. None."],
                ["mock", "You already raised your wild animals, {name}. One of them built you a website."],
                ["no", "No pets. The gift does not shed, bark, or judge you. That last one is my job."],
                ["mock", "A living creature, gift-wrapped, under my watch? What kind of operation do you think I run?"],
                ["laugh", "Aww. No. But I enjoyed watching you hope."],
                ["no", "Nope. Nothing that needs to be fed, walked, or apologized for to the neighbors."]
            ]
        },
        {
            id: "cars",
            words: [
                "car", "new car", "sports car", "truck", "pickup", "suv", "jeep", "tesla", "bmw", "mercedes",
                "lexus", "toyota", "honda", "ford", "chevy", "porsche", "ferrari", "lamborghini", "corvette",
                "mustang", "minivan", "convertible", "motorcycle", "harley", "vespa", "cadillac", "audi", "subaru",
                "volvo", "range rover", "vehicle", "camper", "rv", "tractor", "limo", "limousine", "buick"
            ],
            lines: [
                ["laugh", "Something with an engine! Ha! Oh, you're serious. That's even funnier."],
                ["laugh", "Hahaha. I've seen the budget. The budget does not have wheels."],
                ["no", "No. If I had keys to anything, I'd be doing donuts in the driveway right now."],
                ["mock", "Did you see a giant red bow in the driveway? No? There's your answer."],
                ["mock", "You've been watching those car commercials again. Nobody really does the bow thing."],
                ["no", "Nope. Nothing with a steering wheel, a trunk, or that new-car smell."]
            ]
        },
        {
            id: "jewelry",
            words: [
                "jewelry", "jewellery", "jewels", "diamond", "ring", "necklace", "earring", "bracelet", "pearl",
                "gold", "silver", "tiffany", "pandora", "locket", "pendant", "gem", "ruby", "emerald", "sapphire",
                "tiara", "crown", "brooch", "charm bracelet", "birthstone", "a watch", "new watch", "wristwatch",
                "rolex", "sparkly", "shiny", "bling", "anklet", "cartier"
            ],
            lines: [
                ["mock", "Something that sparkles? I admire the confidence. That's the only thing I'm admiring."],
                ["no", "Nothing sparkly. The only thing shining around here is my personality."],
                ["laugh", "Ha! You were listening for a tiny velvet box, weren't you. No."],
                ["mock", "Jewelry. Classic guess. Classic wrong guess."],
                ["no", "No. Your fingers, wrists, ears and neck will stay exactly as decorated as they are."],
                ["mock", "You think they'd trust ME with jewels? They'd give that job to a taller elf. No."]
            ]
        },
        {
            id: "money",
            words: [
                "cash", "money", "gift card", "giftcard", "gift certificate", "lottery", "lottery ticket", "lotto",
                "scratch off", "scratcher", "a check", "cheque", "dollar", "bucks", "visa card", "amazon card",
                "stocks", "bitcoin", "crypto", "savings bond", "coupon", "a million dollars", "shopping spree",
                "store credit", "cold hard cash", "a wad of cash", "piggy bank"
            ],
            lines: [
                ["no", "Money? This is a gift, not an allowance. No."],
                ["mock", "All this mystery to guard an envelope? Give them some credit. Not store credit. Credit."],
                ["laugh", "Ha! If I knew where the money was, do you think I'd still be working gift security?"],
                ["mock", "Nothing says 'I thought about you for eleven seconds' like money. So, no."],
                ["no", "Nope. No bills, no coins, no plastic rectangle with a balance on it."],
                ["laugh", "Hahaha. You'd just spend it on them anyway. That's exactly why it's not that."]
            ]
        },
        {
            id: "cozy",
            words: [
                "sock", "socks", "fuzzy socks", "slipper", "pajama", "pyjama", "pjs", "pj", "jammies", "robe",
                "bathrobe", "nightgown", "underwear", "mitten", "glove", "long johns", "house shoes", "onesie",
                "snuggie", "matching pajamas", "earmuffs"
            ],
            lines: [
                ["mock", "Something cozy for your feet or your couch? You think they hired security for that?"],
                ["laugh", "Ha! No. Nobody builds a countdown for socks and slippers."],
                ["no", "No. You will have to stay exactly as cozy as you currently are."],
                ["mock", "That's what you'd get if I were in charge. Luckily for you, I only guard."],
                ["no", "Nope. Nothing fuzzy, fleecy or flannel. I ran the three F's check."],
                ["laugh", "Hee hee. That's the guess of a woman who has been given a lot of socks. No."]
            ]
        },
        {
            id: "clothes",
            words: [
                "clothes", "clothing", "sweater", "ugly sweater", "scarf", "scarves", "hat", "beanie", "coat",
                "jacket", "shirt", "blouse", "dress", "skirt", "shoe", "boot", "sneaker", "sandal", "jeans",
                "pants", "legging", "cardigan", "hoodie", "sweatshirt", "sweatpants", "tshirt", "t shirt", "outfit",
                "bra", "belt", "vest", "to wear", "wearable", "uggs", "heels", "tracksuit", "poncho", "shawl"
            ],
            lines: [
                ["no", "Nothing you wear. No sizes were guessed, no gift receipts were prepared."],
                ["mock", "Clothes? So you can say 'I love it' and return it by the 27th? No."],
                ["laugh", "Ha! Nobody here trusts their own taste enough to dress you. No."],
                ["no", "No. Your closet is safe. It has been through enough."],
                ["mock", "You'd unwrap it, say 'oh, how nice,' and we'd both know. So, no."],
                ["no", "Nope. Nothing with a tag, a hanger, or the words 'one size fits most.'"]
            ]
        },
        {
            id: "kitchen",
            words: [
                "air fryer", "airfryer", "instant pot", "instapot", "mixer", "stand mixer", "kitchenaid",
                "kitchen aid", "blender", "vitamix", "ninja", "toaster", "toaster oven", "coffee maker",
                "coffeemaker", "coffee machine", "keurig", "nespresso", "espresso machine", "crockpot", "crock pot",
                "slow cooker", "pressure cooker", "waffle maker", "waffle iron", "pan", "pot", "pots and pans",
                "skillet", "dutch oven", "le creuset", "knife", "knives", "cutting board", "apron", "spatula",
                "tupperware", "microwave", "bread maker", "rice cooker", "cookware", "bakeware", "kettle",
                "cookbook", "cook book", "kitchen", "kitchen gadget", "can opener", "food processor", "juicer",
                "oven mitt", "whisk", "casserole dish", "pyrex", "griddle", "corkscrew", "wine opener", "peeler",
                "potato peeler", "potato masher"
            ],
            lines: [
                ["mock", "A kitchen gadget. So you can cook for the people who gave it to you? Nice try."],
                ["no", "No. It does not chop, blend, fry, or beep when it's done."],
                ["laugh", "Ha! That's not a gift, that's a chore with a power cord."],
                ["mock", "You'd use it twice and then it would live in the cabinet above the fridge. No."],
                ["no", "Nope. Nothing that needs counter space. Your counters can relax."],
                ["mock", "Giving the family cook more equipment isn't a present, it's a request. This isn't a request."]
            ]
        },
        {
            id: "tech",
            words: [
                "phone", "iphone", "android", "samsung", "tablet", "ipad", "laptop", "computer", "macbook", "tv",
                "television", "smart tv", "flat screen", "big screen", "apple watch", "smartwatch", "smart watch",
                "airpods", "headphone", "earbud", "alexa", "google home", "speaker", "camera", "gadget", "drone",
                "robot", "printer", "gopro", "roku", "fire stick", "electronics", "tech", "gps", "smart speaker",
                "ring doorbell", "doorbell", "charger"
            ],
            lines: [
                ["no", "Not a gadget. You're staring at a screen right now, and look how that's going."],
                ["laugh", "Ha! No. If it had a battery, I'd have heard it by now. Have you seen these ears?"],
                ["mock", "A gadget. So it can ask you to update it every eleven days? You deserve better."],
                ["no", "Nope. Nothing that needs charging, pairing, syncing, or a new password."],
                ["mock", "You want technology? This page has a countdown AND me. That's peak technology."],
                ["no", "No. It has no charger. Which means nobody can borrow the charger. You're welcome."]
            ]
        },
        {
            id: "bath",
            words: [
                "candle", "lotion", "bath bomb", "bubble bath", "bath", "soap", "perfume", "body wash",
                "bath salts", "bath and body works", "yankee candle", "fragrance", "diffuser", "essential oils",
                "makeup", "lipstick", "skincare", "hand cream", "potpourri", "bath set", "gift basket", "gift set",
                "nail polish", "shampoo", "body butter", "scented", "smelly", "loofah"
            ],
            lines: [
                ["mock", "Candles and lotions. The official gifts of 'I panicked at the checkout.' No."],
                ["laugh", "Ha! Your bathroom cabinet is already a candle-and-lotion museum. No."],
                ["no", "No. Nothing scented. Not vanilla, not lavender, not 'Winter Cabin Memories.'"],
                ["mock", "Lotion and candles are for a coworker whose name you drew out of a hat. You rank higher."],
                ["no", "Nope. If it smelled like anything, my nose would know. It's forty percent of my face."],
                ["mock", "You think I'm guarding a gift set from the aisle next to the wrapping paper?"]
            ]
        },
        {
            id: "books",
            words: [
                "book", "kindle", "novel", "audiobook", "audible", "magazine", "magazine subscription", "journal",
                "diary", "planner", "book club", "ereader", "e reader", "bible", "devotional", "library card",
                "bookmark", "paperback", "hardcover", "a good book", "nook", "encyclopedia", "dictionary"
            ],
            lines: [
                ["no", "Not a book. Although this guessing saga of yours would fill one."],
                ["mock", "A book? Everyone can feel a book through wrapping paper. Where's the mystery in that?"],
                ["laugh", "Ha! No. Plot twist: it's something else."],
                ["no", "No. Nothing with chapters, pages, or a bookmark you'll lose."],
                ["mock", "You already have a stack you are 'getting to.' Nobody is adding to the stack."]
            ]
        },
        {
            id: "food",
            words: [
                "wine", "chocolate", "candy", "cookie", "fudge", "cake", "pie", "fruitcake", "fruit basket",
                "cheese", "coffee", "tea", "champagne", "whiskey", "bourbon", "beer", "wine club",
                "box of chocolates", "steak", "dinner", "restaurant", "lunch", "brunch", "popcorn", "snack", "food",
                "ham", "turkey", "hickory farms", "meal kit", "bottle", "booze", "vodka", "tequila", "margarita",
                "cocktail", "pizza", "sushi", "lobster", "bacon", "olive oil", "edible arrangement", "dessert",
                "ice cream", "donut", "cheesecake", "truffles", "prosecco", "charcuterie", "hot chocolate", "cocoa",
                "gingerbread", "casserole", "leftovers", "hot dog"
            ],
            lines: [
                ["no", "Not food. You can't eat it. Please don't try."],
                ["mock", "Something tasty? You think I'd still be guarding it? It would have gone 'missing' by now."],
                ["laugh", "Ha! If it were edible, there'd be an elf-sized bite out of it. No."],
                ["no", "Nope. Nothing you can eat, drink, or regift at a dinner party."],
                ["mock", "Something edible. So it's gone by the 26th and I guarded it for nothing? No."],
                ["no", "No snacks. I checked. Thoroughly. For security reasons."]
            ]
        },
        {
            id: "spa",
            standsAlone: true,
            words: [
                "spa", "massage", "facial", "manicure", "pedicure", "mani pedi", "spa day", "day spa", "sauna",
                "nail salon", "salon", "hair appointment", "masseuse", "hot stone", "pampering", "pamper",
                "nails done", "spa weekend", "massage chair", "foot massage", "back rub", "foot rub"
            ],
            lines: [
                ["mock", "A spa day. You, relaxing. I've watched you type guesses and I can't picture it."],
                ["no", "No massage. The only thing getting worked on right now is my patience."],
                ["laugh", "Ha! Cucumbers on your eyes? You'd peek. You'd absolutely peek."],
                ["no", "Nope. No fluffy robe, no cucumber water, no whale music."],
                ["mock", "A relaxing guess. Wrong, but relaxing."]
            ]
        },
        {
            id: "home",
            words: [
                "furniture", "couch", "sofa", "recliner", "chair", "rocking chair", "table", "mattress", "a bed",
                "new bed", "bed frame", "new kitchen", "renovation", "remodel", "new floors", "flooring", "carpet",
                "countertop", "cabinets", "new bathroom", "fridge", "refrigerator", "oven", "stove", "lamp", "rug",
                "curtain", "pillow", "blanket", "quilt", "throw blanket", "sheets", "towel", "weighted blanket",
                "new roof", "paint", "fireplace", "deck", "patio", "new windows", "appliance", "dresser",
                "bookshelf", "decor", "home decor", "vase", "wall art", "painting", "loveseat", "love seat",
                "ottoman", "desk", "new appliances", "heated blanket", "electric blanket", "throw pillow",
                "garage door", "coffee table", "backsplash", "end table", "nightstand"
            ],
            lines: [
                ["laugh", "Ha! You think someone wrapped THAT? Have you seen how these people wrap a shoebox?"],
                ["no", "No. Nothing that needs two people and a pivot to get through the door."],
                ["mock", "Home improvement as a gift. So the present is... contractors in your house? No."],
                ["no", "Nope. No assembly, no leftover screws, no tiny wrench."],
                ["mock", "You've been watching renovation shows again. I can tell. No."],
                ["laugh", "Ha! Where would I even be hiding that? Behind the countdown?"]
            ]
        },
        {
            id: "enormous",
            words: [
                "house", "new house", "mansion", "boat", "yacht", "sailboat", "pool", "swimming pool", "hot tub",
                "jacuzzi", "private island", "private jet", "helicopter", "castle", "cabin", "lake house",
                "beach house", "condo", "vacation home", "summer home", "million dollars", "a million", "the moon",
                "spaceship", "cottage", "farm", "ranch", "timeshare", "penthouse", "villa", "winning lottery",
                "pontoon", "jet ski", "an island", "the world"
            ],
            lines: [
                ["laugh", "HAHAHA. Oh. Oh, you meant that. Give me a second. Hahaha. No."],
                ["mock", "Sure. And I'm six foot four. Aim lower, {name}."],
                ["laugh", "Ha! I've seen the budget. The budget saw your guess and fainted."],
                ["no", "No. They love you lots. Just not real-estate lots."],
                ["mock", "I respect a woman who dreams big. I also work for people with a budget. No."],
                ["mock", "Did you see a moving truck? A crane? A notary? Then no."]
            ]
        },
        {
            id: "announcements",
            words: [
                "grandbaby", "grand baby", "grandchild", "grandkid", "grandson", "granddaughter", "baby",
                "pregnant", "pregnancy", "expecting", "bun in the oven", "engagement", "engaged", "wedding",
                "getting married", "married", "proposal", "proposing", "eloping", "elope", "girlfriend",
                "boyfriend", "fiance", "fiancee", "an announcement", "announcement", "big news", "ultrasound",
                "daughter in law", "son in law"
            ],
            lines: [
                ["no", "Bold. No comment on anyone's personal life. Also no."],
                ["mock", "That's not a guess, that's a hint you're dropping. Noted. And no."],
                ["laugh", "Ha! Smooth. Very subtle. No, and I'm not passing that message along."],
                ["no", "No announcements. I guard gifts, not gossip."],
                ["mock", "Nice try. You can't shake THAT out of a box. No."],
                ["no", "No. Save that question for Christmas dinner, like a normal mother."]
            ]
        },
        {
            id: "cruise",
            standsAlone: true,
            words: [
                "cruise", "cruise ship", "carnival cruise", "royal caribbean", "river cruise", "disney cruise",
                "alaskan cruise", "caribbean cruise", "ship", "sailing", "cruise line", "ocean liner",
                "norwegian cruise"
            ],
            lines: [
                ["no", "A cruise? No. Nobody is putting you on a boat with a buffet."],
                ["laugh", "Ha! No cruise. I get seasick just reading that."],
                ["mock", "A cruise. You'd be running the shuffleboard schedule by day two. No."],
                ["no", "No cruise. No towel animals. I'm sorry about the towel animals."],
                ["mock", "Ahoy, wrong guess. That ship has not sailed, because there is no ship."]
            ]
        },
        {
            id: "beach",
            standsAlone: true,
            words: [
                "beach", "hawaii", "florida", "mexico", "caribbean", "cancun", "bahamas", "jamaica", "aruba",
                "maui", "key west", "miami", "costa rica", "puerto rico", "tropical", "island", "all inclusive",
                "punta cana", "cabo", "bermuda", "tahiti", "fiji", "bora bora", "myrtle beach", "the keys",
                "honolulu", "st lucia", "virgin islands", "turks and caicos", "cozumel", "tulum", "palm trees",
                "the tropics", "snorkeling", "the ocean", "seashore", "gulf shores", "destin", "sanibel", "tampa",
                "belize", "barbados"
            ],
            lines: [
                ["no", "Somewhere tropical? No. Put the sunscreen down."],
                ["laugh", "Ha! Palm trees. No. The only sand in your future is in an hourglass. Tick tock."],
                ["mock", "You typed that with a little umbrella drink in your mind. I could tell. No."],
                ["no", "No beach. No flip-flops. No tiny umbrella in a coconut."],
                ["mock", "Sun and sand. A lovely guess. A lovely, wrong guess."],
                ["no", "Nope. Nothing that calls for a swimsuit or a beach read."]
            ]
        },
        {
            id: "themepark",
            standsAlone: true,
            words: [
                "disney", "disneyland", "disney world", "disneyworld", "magic kingdom", "epcot", "mickey mouse",
                "mickey", "universal studios", "theme park", "amusement park", "six flags", "orlando", "legoland",
                "dollywood", "roller coaster", "cedar point", "water park", "sea world", "seaworld", "busch gardens"
            ],
            lines: [
                ["no", "Rides and mouse ears? No. Not even the sparkly ears."],
                ["laugh", "Ha! You, in a two-hour line for a teacup ride? I'd pay to see it. But no."],
                ["mock", "The happiest place on earth is wherever I am. And no, it's not a theme park."],
                ["no", "No theme park. The only ride here is the emotional one you're on right now."],
                ["mock", "I'm the only magical creature involved in this gift, and I don't do parades."]
            ]
        },
        {
            id: "europe",
            standsAlone: true,
            words: [
                "europe", "paris", "france", "italy", "rome", "london", "england", "ireland", "scotland", "spain",
                "greece", "germany", "venice", "tuscany", "florence", "amsterdam", "iceland", "switzerland",
                "portugal", "barcelona", "eiffel tower", "vatican", "dublin", "britain", "santorini", "prague",
                "vienna", "norway", "sweden", "the alps", "amalfi", "sicily", "lisbon", "madrid", "berlin",
                "edinburgh", "abroad", "overseas", "big ben", "buckingham palace", "the louvre", "croatia",
                "holland", "denmark"
            ],
            lines: [
                ["no", "Europe? No. Au revoir to that guess."],
                ["no", "Non. Nein. No. Nope. That's four languages."],
                ["laugh", "Ha! Ooh la la. And also, no no no."],
                ["mock", "A very glamorous guess. You typed it with an accent, didn't you."],
                ["no", "Not that. No berets, no gondolas, no tiny expensive coffees."],
                ["mock", "You've been watching travel shows again. I admire the ambition. No."]
            ]
        },
        {
            id: "faraway",
            standsAlone: true,
            words: [
                "japan", "tokyo", "australia", "africa", "safari", "china", "india", "egypt", "new zealand",
                "thailand", "bali", "antarctica", "brazil", "peru", "machu picchu", "dubai", "israel",
                "the pyramids", "pyramids", "great wall", "sydney", "korea", "vietnam", "morocco", "the amazon",
                "galapagos", "outer space", "mars", "argentina", "south america", "asia", "singapore", "the arctic"
            ],
            lines: [
                ["laugh", "Ha! That's a long way to go for a wrong guess."],
                ["no", "No. Lovely place, I'm told. Not your present."],
                ["mock", "You just spun a globe and pointed, didn't you. No."],
                ["no", "Nope. Cross that one off the globe."],
                ["mock", "I hear it's beautiful there. I also hear it's not what's under the tree."]
            ]
        },
        {
            id: "places",
            standsAlone: true,
            words: [
                "vegas", "las vegas", "nashville", "new orleans", "chicago", "los angeles", "hollywood", "texas",
                "arizona", "denver", "seattle", "alaska", "montana", "savannah", "charleston", "gatlinburg",
                "san diego", "napa", "wine country", "tennessee", "canada", "memphis", "graceland", "atlanta",
                "dallas", "palm springs", "lake tahoe", "utah", "sedona", "portland", "minnesota", "ohio", "kansas",
                "nebraska", "iowa", "idaho", "toronto", "vancouver", "montreal", "houston", "phoenix", "austin",
                "the casino", "casino", "wisconsin", "oklahoma", "detroit", "cleveland", "pigeon forge"
            ],
            lines: [
                ["no", "Nope. You can stop checking the weather there."],
                ["mock", "Oddly specific. Still oddly wrong."],
                ["laugh", "Ha! Did you pick that by throwing a dart at a map? No."],
                ["no", "No. That place will have to manage without you."],
                ["mock", "Lovely spot. Not your gift. Send it my regards."]
            ]
        },
        {
            id: "outdoors",
            standsAlone: true,
            words: [
                "camping", "tent", "hiking", "skiing", "ski", "snowboard", "ski trip", "fishing", "kayak", "canoe",
                "national park", "yellowstone", "yosemite", "grand canyon", "the mountains", "mountain", "the lake",
                "hot air balloon", "skydiving", "sky diving", "zip line", "zipline", "horseback riding", "rafting",
                "hunting", "bungee", "bungee jumping", "glamping", "campfire", "rock climbing", "scuba", "surfing",
                "parachute", "aspen", "colorado", "smoky mountains", "the woods", "wilderness", "snowmobile"
            ],
            lines: [
                ["laugh", "Ha! You, roughing it? I'd pay to watch. But no."],
                ["no", "No. Nothing that requires bug spray, a helmet, or a signed waiver."],
                ["mock", "The great outdoors. Great guess. Outdoors of the correct answer, though."],
                ["no", "Nope. No trails, no slopes, no 'it builds character.'"],
                ["mock", "Very rugged of you. Go lie down until the feeling passes. No."]
            ]
        },
        {
            id: "concert",
            standsAlone: true,
            words: [
                "concert", "musical", "show", "opera", "symphony", "orchestra", "ballet", "taylor swift", "taylor",
                "eras tour", "beyonce", "bruce springsteen", "springsteen", "elton john", "adele", "garth brooks",
                "george strait", "dolly parton", "dolly", "celine dion", "celine", "cher", "madonna",
                "paul mccartney", "the eagles", "fleetwood mac", "stevie nicks", "michael buble", "buble",
                "andrea bocelli", "bocelli", "ed sheeran", "harry styles", "bon jovi", "rolling stones", "u2",
                "luke bryan", "chris stapleton", "a play", "theater", "theatre", "nutcracker", "comedy show",
                "comedian", "live music", "band", "cirque du soleil", "cirque", "the beatles", "elvis",
                "barry manilow", "josh groban", "kenny chesney", "shania twain", "reba", "neil diamond",
                "rod stewart", "james taylor", "recital", "music festival", "coldplay", "lady gaga", "bruno mars",
                "karaoke", "choir", "piano lessons"
            ],
            lines: [
                ["no", "A show? No. The only one performing here is me, and I'm fantastic."],
                ["laugh", "Ha! You'd sing along louder than the band. Tempting. But no."],
                ["mock", "You want to belt out lyrics in a crowd? You can do that in the kitchen. And you do."],
                ["no", "No. No encore, no opening act, no forty-dollar tour shirt."],
                ["mock", "Have you seen what those cost? I have. I had to sit down. No."],
                ["no", "Nope. You can stop warming up your singing voice."]
            ]
        },
        {
            id: "screens",
            words: [
                "movie", "movie tickets", "netflix", "cinema", "streaming", "hulu", "disney plus", "subscription",
                "spotify", "hbo", "amazon prime", "prime membership", "membership", "costco membership", "dvd",
                "box set", "hallmark movies", "hallmark channel", "cable", "youtube", "podcast", "sirius",
                "satellite radio", "wine subscription", "of the month club", "of the month", "game show", "tv show",
                "talk show"
            ],
            lines: [
                ["laugh", "Ha! Something with a monthly fee? The gift that keeps on billing. No."],
                ["no", "No. Nothing that renews automatically or asks 'are you still watching?'"],
                ["mock", "Something to watch? You have me. I'm free, and I never buffer."],
                ["no", "Nope. No remote, no login, no free trial that quietly becomes a bill."],
                ["mock", "That's a gift you give with four clicks. Somebody here used way more clicks."]
            ]
        },
        {
            id: "football",
            standsAlone: true,
            words: [
                "football", "nfl", "super bowl", "superbowl", "cowboys", "packers", "steelers", "patriots",
                "chiefs", "college football", "football game", "touchdown", "quarterback", "tailgate", "tailgating",
                "broncos", "vikings", "seahawks", "ravens", "bengals", "buccaneers", "raiders", "football tickets",
                "bowl game", "rose bowl", "monday night football", "fantasy football"
            ],
            lines: [
                ["no", "Football? No. Flag on the play."],
                ["laugh", "Ha! You, yelling at a football referee? Actually, I can see it. Still no."],
                ["mock", "Football. So you can freeze on a metal bench for four hours? They like you more than that."],
                ["no", "No football. Not flag, not fantasy, not the kind with the yellow first-down line."]
            ]
        },
        {
            id: "baseball",
            standsAlone: true,
            words: [
                "baseball", "mlb", "world series", "red sox", "cubs", "dodgers", "baseball game", "spring training",
                "ballpark", "home run", "astros", "phillies", "orioles", "baseball tickets", "little league",
                "softball", "white sox", "padres", "mariners", "blue jays"
            ],
            lines: [
                ["no", "Baseball? No. Swing and a miss."],
                ["laugh", "Ha! Peanuts and Cracker Jack? No. Strike one."],
                ["mock", "Baseball. Nine innings of sitting still. You could do that here, watching this countdown."],
                ["no", "No baseball. No seventh-inning stretch. Stretch at home."]
            ]
        },
        {
            id: "hockey",
            standsAlone: true,
            words: [
                "hockey", "nhl", "stanley cup", "hockey game", "puck", "zamboni", "bruins", "red wings",
                "blackhawks", "maple leafs", "hockey tickets", "ice hockey", "hat trick"
            ],
            lines: [
                ["no", "Hockey? No. Nobody is getting checked into the boards this Christmas."],
                ["laugh", "Ha! You just want to ride the Zamboni. Understandable. No."],
                ["mock", "Hockey. So you can sit in a refrigerator and watch people argue? No."],
                ["no", "No hockey. No pucks, no sticks, no penalty box. Though you've earned a few minutes in one."]
            ]
        },
        {
            id: "golf",
            standsAlone: true,
            words: [
                "golf", "golf clubs", "golf lessons", "the masters", "pga", "tee time", "putter", "golf balls",
                "mini golf", "top golf", "topgolf", "golf cart", "driving range", "country club", "golf trip",
                "golf bag", "pebble beach", "augusta", "caddy", "hole in one", "putt putt"
            ],
            lines: [
                ["no", "Golf? No. That guess landed in the water."],
                ["laugh", "Ha! Four hours of chasing a tiny ball. That's not a gift, that's an errand."],
                ["mock", "Golf. You'd be the one keeping everybody's score honest. No."],
                ["no", "No golf. No clubs, no cart, no plaid pants."]
            ]
        },
        {
            id: "othersports",
            standsAlone: true,
            words: [
                "soccer", "tennis", "nascar", "pickleball", "wrestling", "wwe", "rodeo", "kentucky derby",
                "horse race", "horse racing", "olympics", "bowling", "ufc", "boxing", "volleyball", "lacrosse",
                "rugby", "cricket", "monster truck", "wimbledon", "world cup", "gymnastics", "figure skating",
                "roller derby", "indy 500", "formula 1", "f1", "curling", "darts", "bull riding", "polo",
                "ping pong", "badminton", "track and field", "swim meet", "bowling ball", "tennis racket"
            ],
            lines: [
                ["no", "That? No. I'd love to see you in the crowd for it, though."],
                ["laugh", "Ha! Where did that come from? No. Great energy, though."],
                ["mock", "You're just naming things you saw on the TV at the dentist's office. No."],
                ["no", "Nope. Not that. Though I would pay to hear you heckle."],
                ["mock", "A very spirited guess. Spirit doesn't make it right. No."]
            ]
        },
        {
            id: "fitness",
            words: [
                "peloton", "gym membership", "gym", "treadmill", "exercise bike", "stationary bike", "weights",
                "dumbbells", "yoga", "yoga mat", "personal trainer", "fitbit", "scale", "diet", "weight watchers",
                "elliptical", "pilates", "exercise equipment", "exercise", "workout", "running shoes",
                "stairmaster", "vitamins", "protein powder", "fitness tracker", "step counter", "zumba",
                "kettlebell", "rowing machine", "thighmaster", "fitness", "spin class", "bootcamp", "jump rope",
                "resistance bands"
            ],
            lines: [
                ["mock", "Nobody who loves you gives you a gym membership. And these people love you. Annoyingly."],
                ["laugh", "Ha! 'Merry Christmas, please sweat.' No."],
                ["no", "No. Giving exercise equipment is how you get uninvited from next Christmas."],
                ["mock", "A fancy exercise machine is just an expensive place to hang laundry. So, no."],
                ["no", "Nope. Nobody here is brave enough for that gift. Or foolish enough."],
                ["laugh", "Ha! The only thing getting a workout around here is your typing finger."]
            ]
        },
        {
            id: "toys",
            words: [
                "puzzle", "jigsaw", "board game", "video game", "card game", "playing cards", "lego", "toy", "doll",
                "scrabble", "monopoly", "bingo", "crossword", "sudoku", "coloring book", "craft", "knitting",
                "yarn", "sewing machine", "cricut", "paint set", "art supplies", "crochet", "quilting",
                "teddy bear", "stuffed animal", "nintendo", "nintendo switch", "playstation", "xbox", "wii",
                "bicycle", "bike", "e bike", "scooter", "train set", "dollhouse", "rubiks cube", "yahtzee",
                "mahjong", "dominoes", "trivial pursuit", "uno", "cross stitch", "embroidery", "paint by numbers",
                "easel", "telescope", "ukulele", "guitar", "piano", "harmonica", "kite", "skateboard",
                "roller skates", "trampoline", "deck of cards", "pool table"
            ],
            lines: [
                ["no", "No. Nothing with little pieces that end up in the vacuum. Which it also isn't."],
                ["laugh", "Ha! You just want something to beat everyone at on Christmas night. No."],
                ["mock", "A hobby in a box. So it can live in the closet with the other hobbies? No."],
                ["no", "Nope. Nothing with instructions, dice, or 'ages 8 and up' on it."],
                ["mock", "Cute guess. That's a stocking stuffer, {name}. I'm guarding the big one."]
            ]
        },
        {
            id: "garden",
            words: [
                "plant", "houseplant", "house plant", "flower", "bouquet", "roses", "orchid", "garden tools",
                "gardening", "garden gnome", "gnome", "seeds", "greenhouse", "bird feeder", "bird bath",
                "birdhouse", "poinsettia", "succulent", "wreath", "shrub", "shrubbery", "wind chimes", "lawn mower",
                "mower", "wheelbarrow", "hose", "shovel", "raised beds", "fern", "cactus", "tulips", "bonsai",
                "compost", "potting soil", "leaf blower", "snow blower", "rake", "hummingbird feeder", "chia pet",
                "herb garden", "bulbs"
            ],
            lines: [
                ["no", "No. Nothing that needs watering. You have enough dependents."],
                ["laugh", "Ha! One more thing to keep alive? You've done your time."],
                ["mock", "You think I'm guarding shrubbery? I'm insulted. Mildly. No."],
                ["no", "Nope. Nothing that blooms, wilts, or needs to sit near a window."],
                ["mock", "Dirt-adjacent gifts are for spring. It's Christmas. No."]
            ]
        },
        {
            id: "sentimental",
            words: [
                "photo", "picture", "photo album", "photo book", "picture frame", "frame", "family photo",
                "family portrait", "portrait", "scrapbook", "a poem", "poem", "a letter", "handmade", "homemade",
                "macaroni art", "a drawing", "drawing", "coupon book", "a song", "ornament", "framed photo",
                "digital frame", "mug", "coffee mug", "best mom mug", "photo calendar", "canvas", "collage",
                "handprint", "keepsake", "memory book", "slideshow", "home movies", "family tree", "recipe book",
                "something you made", "travel mug", "tumbler", "stanley cup tumbler", "stanley"
            ],
            lines: [
                ["mock", "Something for the wall? You've covered every wall. There are no walls left, {name}."],
                ["no", "No. Nobody made you macaroni art this year. They've grown up. Allegedly."],
                ["laugh", "Ha! Like the 'World's Best Mom' mug? You already own four. Deserved. But no."],
                ["no", "Nope. Nothing to hang, frame, or stick on the fridge."],
                ["mock", "Something sentimental? You've seen their handwriting. Be glad it's a no."]
            ]
        },
        {
            id: "accessories",
            words: [
                "purse", "handbag", "coach bag", "coach purse", "louis vuitton", "gucci", "kate spade",
                "michael kors", "wallet", "tote", "tote bag", "designer bag", "new purse", "clutch", "vera bradley",
                "prada", "chanel", "fanny pack", "crossbody"
            ],
            lines: [
                ["no", "No. You have a perfectly good one with nine crumpled receipts and a mint in it."],
                ["laugh", "Ha! Designer? You've seen who's shopping. They think 'designer' means 'has a zipper.'"],
                ["mock", "A new one of those. To hold what? All these guesses?"],
                ["no", "Nope. Nothing with a strap, a clasp, or a tiny pocket for lip balm."]
            ]
        },
        {
            id: "christmas",
            words: [
                "santa", "santa claus", "reindeer", "sleigh", "north pole", "snowman", "rudolph",
                "christmas spirit", "peace on earth", "world peace", "white christmas", "mistletoe", "eggnog",
                "candy cane", "stocking", "stocking stuffer", "partridge in a pear tree", "partridge",
                "five golden rings", "tinsel", "grinch", "frosty", "nutcracker doll", "christmas magic",
                "a miracle", "miracle", "jingle bells", "turtle doves", "figgy pudding", "frankincense", "myrrh",
                "snow globe"
            ],
            lines: [
                ["laugh", "Ha! Do you know how hard that is to wrap? The corners alone. No."],
                ["mock", "Very festive. Very wrong. Fa la la la no."],
                ["no", "No. Santa handles that department. I handle this one. Underpaid, I might add."],
                ["mock", "That's a Christmas carol, not a guess. Try again without humming."],
                ["no", "Nope. Festive, but no. Have a candy cane and think it over."]
            ]
        },
        {
            id: "momwishes",
            words: [
                "peace and quiet", "quiet", "nap", "a nap", "sleep", "a day off", "day off", "clean house",
                "a clean house", "someone to clean", "do the dishes", "dishes", "a break", "time to myself",
                "me time", "alone time", "housekeeper", "maid", "cleaning service", "cleaning lady",
                "a clean kitchen", "everyone getting along", "no fighting", "a clean room", "grandkids who call",
                "a phone call", "call your mother", "silence", "sleeping in", "breakfast in bed", "patience",
                "sanity"
            ],
            lines: [
                ["laugh", "Ha! In this family? At Christmas? No."],
                ["mock", "That's not a gift, that's a miracle. Wrong department."],
                ["no", "No. I can't wrap that. Nobody can. People have tried."],
                ["mock", "A very mom wish. Sadly, I guard gifts, not fantasies."],
                ["laugh", "Hahaha. You dream big, {name}. No."]
            ]
        },
        {
            id: "nothing",
            words: [
                "nothing", "nothing at all", "coal", "lump of coal", "bag of coal", "rock", "a rock", "pet rock",
                "empty box", "an empty box", "dirt", "a stick", "stick", "zilch", "nada", "zero", "squat", "bupkis",
                "lint", "dust", "a rubber band", "a paperclip", "an iou", "iou", "disappointment", "a joke",
                "a prank", "gag gift", "trash", "garbage", "junk", "regift", "fruitcake again"
            ],
            lines: [
                ["laugh", "Ha! Setting the bar on the floor so you can't be disappointed. Smart. Wrong, but smart."],
                ["no", "No. There is a real gift. I don't guard empty boxes. I have standards."],
                ["mock", "That's the saddest guess I've heard all day. Have some self-respect, {name}."],
                ["mock", "Coal is for the naughty list. You're on the 'asks too many questions' list. Different list."],
                ["no", "Nope. Somebody actually tried this year. I was as surprised as you'll be."],
                ["laugh", "Hahaha. Have a little faith in your family. A little. Not a lot."]
            ]
        }
    ];

    /* ------------------------------------------------------------------
     * Small talk. beatsThings: wins even if a gift is also named.
     * neverCoy: always answers from its own lines (no random coy swap).
     * shortOnly: only for guesses of three words or fewer.
     * ------------------------------------------------------------------ */
    const CHAT_CATEGORIES = [
        {
            id: "rank",
            beatsThings: true,
            words: [
                "im your mother", "i am your mother", "your mother", "im your mom", "i am your mom", "im the mom",
                "grounded", "no dinner", "no cookies for you", "out of the will", "i brought you into this world",
                "because i said so", "young man", "i gave birth", "tell your mother", "i raised you",
                "do as youre told", "dont make me", "or else", "ill tell santa", "coal for you", "in trouble",
                "i demand", "i command", "this instant", "mister", "im warning you", "last chance", "i order you",
                "count to three", "dont test me", "wait until", "ill call santa", "youre in trouble", "i insist"
            ],
            lines: [
                ["mock", "You can't ground me. I live in a website."],
                ["laugh", "Ha! Pulling rank. That works on your kids. I'm an elf. In December, I outrank you."],
                ["mock", "Noted, and filed under 'adorable.'"],
                ["mock", "You're somebody's mother. Not mine. Mine is named Tinsel, and she'd tell you to wait, too."],
                ["laugh", "Ha! 'Because I said so' has no power here. I checked my contract."],
                ["mock", "I've been threatened by reindeer. You don't scare me. Okay, a little. Still not telling."],
                ["mock", "The mom voice. Through a keyboard. Impressive. Ineffective, but impressive."]
            ]
        },
        {
            id: "bribes",
            beatsThings: true,
            words: [
                "ill pay you", "i will pay you", "pay you", "bribe", "ill give you", "i will give you",
                "ill bake you", "name your price", "how much do you want", "ill make it worth", "what will it take",
                "cookies for you", "ill make you cookies", "bake you cookies", "ill tip you",
                "a little something for you", "make a deal", "lets make a deal", "whats your price"
            ],
            lines: [
                ["mock", "Are you bribing a security professional? ...How many cookies? No. NO. I'm incorruptible."],
                ["laugh", "Ha! I can't be bought. I can be rented, but not for this."],
                ["mock", "Keep your money. Watching you squirm is payment enough."],
                ["mock", "Bribery is a naughty-list offense. I'm writing it down. In pen."],
                ["laugh", "Tempting. Double it. ...Kidding. Triple it. ...Still kidding. Not telling."]
            ]
        },
        {
            id: "insults",
            beatsThings: true,
            words: [
                "stupid", "stupid elf", "dumb", "dumb elf", "annoying", "youre annoying", "i hate you", "hate you",
                "rude", "jerk", "youre mean", "so mean", "meanie", "shut up", "idiot", "useless", "youre the worst",
                "the worst", "not funny", "bad elf", "brat", "smart aleck", "smart mouth", "sassy", "obnoxious",
                "twerp", "punk", "youre fired", "fired", "liar", "you stink", "ugh", "you little", "pest",
                "pain in the neck", "smug", "cheeky", "wise guy", "know it all", "i dont like you", "not nice",
                "naughty elf", "little stinker", "stinker", "you rat", "irritating", "unhelpful"
            ],
            lines: [
                ["laugh", "Ha! I've been called worse by reindeer. Before breakfast."],
                ["mock", "Insulting the guard does not open the vault. It does make the guard smug."],
                ["mock", "Sticks and stones may break my bones, but I'm still not telling you."],
                ["laugh", "Hahaha. Someone's getting cranky. The countdown is working exactly as designed."],
                ["mock", "Name-calling. From a mother. On the internet. I'm telling Santa."],
                ["mock", "I'm not annoying. I'm thorough. Annoyingly thorough."]
            ]
        },
        {
            id: "sweet",
            neverCoy: true,
            words: [
                "i love you", "love you", "thank you", "thanks", "youre funny", "you are funny", "youre cute",
                "youre the best", "good job", "i like you", "youre sweet", "merry christmas", "this is fun",
                "this is cute", "so cute", "adorable", "i love it", "i love this", "this is great",
                "youre adorable", "bless you", "god bless", "youre a good elf", "good elf", "nice elf",
                "youre my favorite", "well done", "this is wonderful", "this is amazing", "so sweet",
                "youre hilarious", "you crack me up"
            ],
            lines: [
                ["sweet", "Oh. Well. That's... nice. Don't tell the other elves I went soft."],
                ["sweet", "Stop that. I'm trying to be smug and you're ruining it."],
                ["sweet", "They built this because they love you a ridiculous amount. I'm just the security."],
                ["sweet", "Flattery won't get you a hint. It did get you this: you're my favorite guesser."],
                ["sweet", "For the record, {name}, you're the nicest person I've ever refused to help."],
                ["sweet", "I'm blushing. Elves blush green. You can't see it, but it's happening."]
            ]
        },
        {
            id: "hints",
            neverCoy: true,
            words: [
                "hint", "clue", "tell me", "please", "just tell me", "give me a hint", "one hint", "what is it",
                "whats in the box", "come on", "pretty please", "spill", "spill it", "narrow it down",
                "first letter", "what does it start with", "rhymes with", "help me", "help", "throw me a bone",
                "be nice", "one little hint", "a tiny hint", "i need a hint", "what did you get me",
                "what did they get me", "whats my present", "whats my gift", "what am i getting", "show me"
            ],
            lines: [
                ["hint", "A hint? Fine. It is smaller than Texas."],
                ["hint", "Here's your hint: it will make sense on Christmas Eve."],
                ["hint", "Hint: it is not a vacuum."],
                ["hint", "Okay, one clue. It's a gift. For you. For Christmas. You're welcome."],
                ["hint", "It contains at least one vowel."],
                ["hint", "Hint: it is closer today than it was yesterday."],
                ["hint", "It was picked on purpose, by someone who knows you. That's all you get."],
                ["hint", "It has never been to the moon."],
                ["hint", "Clue: you will find out what it is at exactly the moment you find out."],
                ["hint", "It is not a pony. Sorry. I know you had hopes."],
                ["hint", "The first letter is somewhere in the alphabet."],
                ["hint", "Hint: it is not in this text box. Stop looking in the text box."],
                ["hint", "It's not socks. That one's free."],
                ["hint", "Big hint: it is the thing you'll find out about on Christmas Eve."],
                ["hint", "It is not coal. I looked. You're welcome."],
                ["hint", "A real clue this time: I know what it is. Useful, right?"]
            ]
        },
        {
            id: "family",
            words: [
                "coming home", "home for christmas", "my family", "family", "my kids", "my children", "the kids",
                "a hug", "hug", "everyone home", "all of us", "my son", "my daughter", "health", "happiness",
                "its you", "you are the gift", "your presence", "you being here", "having you home", "seeing you",
                "your love", "love and happiness", "my babies", "my boy", "family dinner", "all my kids",
                "your company"
            ],
            lines: [
                ["sweet", "Okay, that one got me. I'm not mocking that. I'm not answering it, either."],
                ["sweet", "Aww. You're making it very hard to be smug. Next guess, quickly."],
                ["maybe", "That's a mom answer if I ever heard one. No comment. Emotionally or otherwise."],
                ["sweet", "Stop it. I have a reputation. Guess something ridiculous so I can laugh again."],
                ["sweet", "They said you'd say something like that. They know you pretty well."]
            ]
        },
        {
            id: "technicallyright",
            words: [
                "surprise", "gift", "present", "a secret", "secret", "mystery", "a thing", "stuff", "an object",
                "an item", "goodies", "treat", "christmas gift", "christmas present", "my present", "my gift",
                "a box"
            ],
            lines: [
                ["mock", "Technically correct. Completely useless. Well done."],
                ["laugh", "Ha! So it's a present. At Christmas. Sharp detective work, {name}."],
                ["mock", "Yes. It is that. You've cracked the case wide shut."],
                ["mock", "Correct! And it tells you exactly nothing. Next."],
                ["laugh", "Oh, you think you're clever. I'm the clever one. It says so on my badge."],
                ["mock", "I'll allow it, on a technicality. The judges award you zero points."]
            ]
        },
        {
            id: "adjectives",
            words: [
                "fun", "exciting", "excitement", "thrill", "amazing", "awesome", "wonderful", "special", "perfect",
                "great", "good", "nice", "the best", "best", "fantastic", "incredible", "thoughtful", "lovely",
                "cool", "magical", "unforgettable", "priceless", "a good one", "beautiful", "pretty", "useful",
                "practical", "fancy", "cute", "sweet", "meaningful", "something nice", "impressive", "epic",
                "the best gift ever"
            ],
            lines: [
                ["mock", "That's an adjective, not a guess. I need a noun."],
                ["laugh", "Ha! Describing it nicely won't make me name it."],
                ["mock", "Complimenting the gift now? It can't hear you. I can. Still no hints."],
                ["maybe", "I'd hope so. Somebody put real thought into it. That's all I'll say."],
                ["mock", "Sure, let's go with that. You've narrowed it down to every nice thing on earth."]
            ]
        },
        {
            id: "card",
            words: [
                "card", "a card", "christmas card", "greeting card", "hallmark card", "envelope", "an envelope",
                "a note", "a piece of paper", "paper", "a sticky note", "a post it", "a thank you note"
            ],
            lines: [
                ["mock", "Just a card? You think I put on the full uniform to guard a card?"],
                ["laugh", "Ha! A card. With a nice sentiment in it. They did better than that. Slightly."],
                ["no", "No. I don't guard stationery."],
                ["mock", "A card is what comes WITH a present, {name}. Guess the present."],
                ["laugh", "Ha! Aim a little higher. Not house higher. Just higher."]
            ]
        },
        {
            id: "meta",
            words: [
                "countdown", "a countdown", "website", "a website", "this website", "web site", "webpage", "timer",
                "clock", "this page", "the internet", "an app", "app", "a chat with an elf", "a text box",
                "text box", "a button", "snowflakes", "a link", "a screen saver"
            ],
            lines: [
                ["laugh", "Ha! Yes. The gift is this website. Merry Christmas. ...No. Obviously."],
                ["mock", "The countdown is the wrapping paper, {name}. You're guessing the wrapping paper."],
                ["no", "No. The countdown is how long you wait. It is not the thing you're waiting for."],
                ["mock", "You think this page is the gift? I'm a bonus feature. A delightful one."],
                ["laugh", "Imagine. The timer hits zero and it just says 'that was it.' I'd respect that."]
            ]
        },
        {
            id: "jingles",
            words: [
                "who are you", "what are you", "your name", "whats your name", "are you real", "are you a robot",
                "are you ai", "are you an elf", "who made you", "who is this", "whos this", "jingles", "elf",
                "an elf", "how old are you", "where are you", "are you santa", "do you work for santa",
                "who built this", "who built you", "are you a person", "are you human", "who am i talking to",
                "is this my son", "is that you", "mr jingles", "gift security", "your job", "your hat", "your ears"
            ],
            lines: [
                ["mock", "Jingles. Head of Gift Security. I'd show you my badge, but it's very small."],
                ["laugh", "I'm the elf standing between you and your present. I also do my own stunts."],
                ["mock", "Name: Jingles. Job: guarding this. Hobbies: watching you guess."],
                ["mock", "I'm a trained professional. The hat is part of the uniform. Stop looking at the hat."],
                ["mock", "This is about your gift, not my life story. Which is excellent, by the way."],
                ["mock", "Jingles. Third-generation gift security. My father guarded a bicycle in 1987. Legendary."]
            ]
        },
        {
            id: "greetings",
            neverCoy: true,
            words: [
                "hi", "hello", "hey", "good morning", "good evening", "good afternoon", "good night", "howdy",
                "whats up", "hi jingles", "hello there", "hi there", "hey there", "yo", "greetings", "how are you",
                "hows it going", "hiya", "sup", "anybody there", "anyone there", "knock knock", "testing", "test"
            ],
            lines: [
                ["mock", "Hello. That's not a guess, that's manners. I respect it. Now guess."],
                ["laugh", "Hi! Buttering up the guard, I see. It's working a little. Keep going."],
                ["mock", "Greetings. State your guess and prepare to be judged."],
                ["sweet", "Well hello, {name}. They told me you'd show up. They told me a LOT about you."],
                ["mock", "Hi. I'm Jingles. I know what it is and you don't. Great to meet you."]
            ]
        },
        {
            id: "stumped",
            words: [
                "i dont know", "dont know", "no idea", "idk", "dunno", "not sure", "no clue", "i give up",
                "give up", "stumped", "beats me", "who knows", "i cant guess", "cant guess", "i have no idea",
                "you tell me", "i quit", "im stumped", "im out of ideas", "out of ideas", "out of guesses",
                "i got nothing", "ive got nothing", "no guesses", "i surrender", "uncle", "clueless",
                "i cant think", "im lost"
            ],
            lines: [
                ["mock", "That's the most honest thing anyone has typed in this box."],
                ["laugh", "Ha! Giving up already? The countdown and I have all the time in the world."],
                ["mock", "That's not a guess. It is, however, accurate."],
                ["mock", "Not knowing is the whole point, {name}. You're doing great at it."],
                ["mock", "Stumped? Good. That's exactly what they're paying me for."],
                ["laugh", "Quitters don't get hints. Non-quitters also don't get hints. But still."]
            ]
        },
        {
            id: "laughing",
            shortOnly: true,
            words: [
                "lol", "haha", "hahaha", "hehe", "lmao", "ha", "funny", "very funny", "hilarious", "rofl", "ha ha",
                "ha ha ha", "tee hee", "good one", "you got me", "touche", "fair enough", "wow", "oh my"
            ],
            lines: [
                ["laugh", "See? I'm hilarious. Somebody write that down."],
                ["mock", "Laugh all you want. Still not telling you."],
                ["laugh", "I know. I'm wasted in gift security."],
                ["mock", "Was that a reaction or a guess? Either way, no hints."]
            ]
        },
        {
            id: "stalling",
            shortOnly: true,
            words: [
                "hm", "hmm", "um", "umm", "uh", "er", "let me think", "thinking", "give me a minute", "hold on",
                "wait", "one sec", "one second", "ok", "okay", "fine", "whatever", "well", "so", "alright",
                "all right", "interesting", "oh", "ah", "huh", "really", "seriously", "sigh"
            ],
            lines: [
                ["mock", "Take your time. The countdown certainly is."],
                ["laugh", "Ha! I can hear the gears turning from in here."],
                ["mock", "That's not a guess. That's a noise."],
                ["mock", "Thinking out loud doesn't count. Thinking quietly doesn't count either. Guess."]
            ]
        },
        {
            id: "questions",
            words: [
                "bigger than", "smaller than", "breadbox", "bread box", "expensive", "how much", "cost",
                "can i wear", "wear it", "alive", "how big", "how small", "what color", "will i like", "do i want",
                "do i need", "does it fit", "can i eat", "eat it", "is it heavy", "heavy", "is it big",
                "is it small", "animal vegetable or mineral", "twenty questions", "20 questions", "yes or no",
                "where is it", "in the house", "who bought", "how many", "plug in", "batteries", "is it soft",
                "is it fragile", "fragile", "does it make noise", "can i use it", "use it", "have i seen it",
                "do i already have", "did i ask for", "is it on my list", "my list", "wish list", "can i hold it",
                "is it round", "what shape", "is it new", "one or many", "more than one", "warmer", "colder",
                "am i close", "am i warm", "am i getting warmer", "hot or cold", "getting warmer", "close",
                "will i love it", "going to love it", "big", "huge", "small", "little", "tiny", "large", "giant",
                "medium", "soft", "hard", "round", "square", "flat"
            ],
            lines: [
                ["mock", "I don't do yes-or-no questions. Or no-or-yes questions."],
                ["laugh", "Ha! Nice try, detective. This isn't twenty questions. It's zero questions."],
                ["mock", "Good question. Shame I only accept guesses."],
                ["mock", "I could answer that. I could also keep my job. I pick the job."],
                ["mock", "That's classified. So is the answer to your next question."],
                ["laugh", "Ha! The classic 'ask it sideways' trick. I invented that trick."],
                ["mock", "My lawyer, who is also an elf, advises me not to answer that."],
                ["mock", "You'll have the answer to that on Christmas Eve. Funny how that works."],
                ["mock", "I plead the fifth. Elves have a fifth. It's mostly about cookies."],
                ["mock", "Questions cost one hint each, and you have zero hints."]
            ]
        }
    ];

    /* ------------------------------------------------------------------
     * The coy pool. Used at random for any guess, so getting one of these
     * means nothing. Keep every line usable for ANY guess, right or wrong.
     * ------------------------------------------------------------------ */
    const COY_LINES = [
        ["maybe", "I can neither confirm nor deny."],
        ["maybe", "Interesting. Very interesting. Next question."],
        ["maybe", "Hmm. Hmmmm. Hmmmmmmm. Moving on."],
        ["maybe", "No comment. And no comment on my no comment."],
        ["maybe", "That's certainly a guess. I'll say that much. I'll say only that much."],
        ["maybe", "Maybe. Maybe not. I'm legally a vault."],
        ["maybe", "You might be warm. You might be freezing. Elves can't feel temperature."],
        ["maybe", "I'm writing that one down. I write them all down. Don't read into it."],
        ["maybe", "Could be. Could also not be. That's how guessing works."],
        ["maybe", "My lips are sealed. Elf-sealed. That's the tightest seal there is."],
        ["maybe", "I'm not nodding and I'm not shaking my head. The bell on my hat would give me away."],
        ["maybe", "Noted. Filed. Not commented upon."],
        ["maybe", "Ask me again on Christmas Eve."],
        ["maybe", "That's between me and the gift."],
        ["maybe", "Wouldn't you like to know. I mean, obviously you would. That's why you're here."],
        ["maybe", "I say this to all the guesses: no comment."],
        ["suspicious", "Who have you been talking to?"],
        ["suspicious", "My face is doing nothing. Stop reading my face."],
        ["suspicious", "Why would you guess that? No, don't tell me. Actually, tell me. No. Don't."],
        ["suspicious", "Have you been snooping? You have a snooping look about you."],
        ["suspicious", "Did someone put you up to that guess? Names. I want names."],
        ["suspicious", "I'm not saying anything. Notice how I'm not saying anything."],
        ["suspicious", "You're watching for a reaction. There's no reaction. This is just my face."],
        ["suspicious", "Hold on. Have you been going through somebody's browser history?"],
        ["suspicious", "That's the kind of guess that makes a security elf say nothing at all."],
        ["suspicious", "I've been trained to withstand exactly this."],
        ["suspicious", "Careful, {name}. I answer like this at random, just to keep you up at night."],
        ["suspicious", "Narrowing my eyes at you. I do that sometimes. For no reason. Or for a reason."]
    ];

    /* She already tried this one. Deliberately neutral: never says whether the earlier guess was right. */
    const REPEAT_LINES = [
        ["suspicious", "You already said that. Asking twice doesn't change my face."],
        ["maybe", "We've been here before. My answer hasn't moved an inch."],
        ["suspicious", "Deja vu. You already tried that one, and I already didn't budge."],
        ["maybe", "Repeating it louder doesn't work on elves. Whatever I said last time, I meant it."],
        ["suspicious", "Same guess, same me. Were you hoping I'd blink?"],
        ["maybe", "You said that already. I keep notes. Detailed ones."],
        ["suspicious", "Again? Interesting that you keep circling back. I won't say why it's interesting."],
        ["maybe", "That one's already in the guess pile. The pile does not give refunds."]
    ];

    const EMPTY_LINES = [
        ["mock", "You have to actually type something. I'm good, but I'm not a mind reader."],
        ["mock", "A blank guess. Mysterious. Also not allowed."],
        ["mock", "The box is for words. Put some in it."],
        ["mock", "Silence. Bold strategy. Try letters."],
        ["mock", "You pressed the button with nothing in the box. I saw that."]
    ];

    /* Only punctuation or emoji. */
    const SYMBOL_LINES = [
        ["mock", "Was that a guess or a facial expression?"],
        ["laugh", "Ha! I don't speak hieroglyphics. Use your words."],
        ["mock", "Very expressive. Now try the alphabet."],
        ["mock", "I felt that. I didn't understand it, but I felt it."],
        ["mock", "Punctuation and pictures are not guesses. I checked the rulebook. I wrote the rulebook."]
    ];

    const SINGLE_CHARACTER_LINES = [
        ["mock", "One character? This isn't a quiz show. Buy a vowel somewhere else."],
        ["laugh", "Ha! That's not a guess, that's a typo with confidence."],
        ["mock", "A bold opening move. Maybe add a few more letters."],
        ["mock", "I'm going to need at least a whole word to judge you properly."]
    ];

    const LONG_GUESS_LINES = [
        ["mock", "I'm an elf, not a book club. Shorter, please."],
        ["laugh", "Ha! I stopped reading at the second comma. Summarize."],
        ["mock", "That's not a guess, that's a holiday newsletter."],
        ["mock", "My attention span is elf-sized. Try again in ten words or less."],
        ["mock", "You typed all of that and I'm still not telling you. Efficient of me, isn't it."]
    ];

    const GIBBERISH_LINES = [
        ["laugh", "Ha! Did you just sit on the keyboard?"],
        ["mock", "Is that a guess, or did the cat walk across the keys?"],
        ["mock", "I speak fluent elf and even I don't know what that was."],
        ["mock", "Bless you."],
        ["laugh", "That's either a typo or a password. Try again with vowels."],
        ["mock", "Frustration typing. A classic. Feel better?"]
    ];

    /* ------------------------------------------------------------------
     * Fallbacks for a guess nothing else recognizes.
     * ------------------------------------------------------------------ */
    const FALLBACK_LINES = {
        laugh: [
            "Ha! {Guess}. Oh, that's good. Wrong, but good.",
            "Hahaha. {Guess}? I'm telling the other elves that one.",
            "{Guess}! Ha! No. But thank you, I needed that.",
            "Ha! You typed '{guess}' with your whole chest. Love that for you.",
            "Oh, {name}. {Guess}? Hee hee. No.",
            "I just snorted. Elves don't usually snort. {Guess}. Wow.",
            "{Guess}? Ha! Where do you come up with these?",
            "Hahaha. No. But I'm framing that guess.",
            "Ha! Not even the reindeer saw that one coming.",
            "{Guess}. Hee. Give me a moment. Hee hee. Okay. No.",
            "Ha! I'll add '{guess}' to the wall of wrong guesses. Front and center.",
            "Oh, that's adorable. Wrong. But adorable.",
            "Ha! If it were {guess}, I'd have told you just to see your face.",
            "Hahaha. {Guess}. You're a delight. An incorrect delight.",
            "I laughed so hard my hat fell off. {Guess}. No.",
            "Ha! Bold. Wrong. Bold and wrong, the classic combo.",
            "{Guess}? Oh, I wish. That would have been hilarious.",
            "Ha! That one's going in the elf group chat.",
            "Hee hee. No. Keep them coming, though. This is the best part of my day.",
            "Ha! {Guess}. In THIS economy?",
            "You said '{guess}' and somewhere a reindeer rolled its eyes.",
            "Ha! No. But you get a point for creativity. Points are worth nothing."
        ],
        mock: [
            "{Guess}. You looked at this whole mysterious countdown and went with {guess}.",
            "'{Guess}.' Really. Final answer? Doesn't matter. It's wrong.",
            "I expected better from the woman who always knows where everyone's shoes are.",
            "I'm an elf, and even I got a chill from that guess.",
            "{Guess}? Did you just look around the room and name something?",
            "You're guessing like someone who shakes presents. Oh, wait.",
            "That guess had confidence. It had nothing else, but it had confidence.",
            "{Guess}. Mm-hm. And how long did you think about that one? Be honest.",
            "Swing and a miss, {name}. A big, beautiful miss.",
            "I've heard a lot of guesses in my career. That was one of them.",
            "{Guess}? You're overthinking it. Or underthinking it. One of the thinkings.",
            "Not your best work. I've seen your best work. They built you a website.",
            "You could just wait for Christmas Eve like a normal person. But here we are. And no.",
            "That's a guess you make when you've run out of guesses.",
            "{Guess}. Write that on a piece of paper. Now throw the paper away.",
            "The guessing committee has reviewed '{guess}' and would like you to try again.",
            "Wrong, but said with such authority. Very mom.",
            "If guessing were an Olympic event, that one would not have qualified.",
            "{Guess}? Somebody's been peeking in the wrong closets.",
            "I'd tell you how wrong that is, but watching you find out is so much better.",
            "That guess wandered in from a completely different Christmas.",
            "Bless your heart. No."
        ],
        no: [
            "No.",
            "{Guess}? No.",
            "Nope.",
            "No. Next.",
            "That's a no from me. And I'm the only one who counts.",
            "Not {guess}. Not even a little bit.",
            "No. And I say this as a professional: no.",
            "{Guess}: incorrect. Thank you for playing.",
            "{Guess}. No. Flat no. Pancake-flat no.",
            "{Guess}? Negative.",
            "Nope. Try again. Or don't. The countdown doesn't care.",
            "It is not {guess}. I checked. Twice. Like the list.",
            "No, {name}.",
            "N. O. Two letters. Both of them for you.",
            "Wrong. Next contestant. Oh, it's you again.",
            "No. And I say that with love. And smugness. Mostly smugness.",
            "Nope. Cross '{guess}' off the list.",
            "{Guess} is not what it is.",
            "No. I'd let you down gently, but I don't know how.",
            "{Guess}? Nah.",
            "Not it.",
            "Wrong. Confidently, festively wrong.",
            "{Guess}? No. But what a world that would be."
        ]
    };

    /* Stuck in front of the answer when ctx.guessNumber hits one of these. Neutral on purpose. */
    const MILESTONE_LINES = {
        5: [
            "Five guesses in. Pace yourself.",
            "Guess number five. I've started a chart.",
            "That's five. I'm told you were going to 'just try one.'"
        ],
        10: [
            "Guess number ten. The countdown is right there, you know.",
            "Ten guesses. Double digits. I'm so proud. And so tired.",
            "Ten! You're officially committed to this."
        ],
        15: [
            "Fifteen guesses. There's no prize for volume, you know.",
            "Guess fifteen. At this point we're basically coworkers.",
            "Fifteen. I've stopped counting on my fingers."
        ],
        25: [
            "Twenty-five guesses. One for every day of December up to Christmas. Coincidence? Yes.",
            "Guess twenty-five. I've had shorter careers.",
            "Twenty-five. The other elves have started a betting pool."
        ],
        50: [
            "FIFTY guesses. I'm calling Santa. Not to report you. Just to brag.",
            "Guess number fifty. They are going to hear about this at dinner.",
            "Fifty. Five-zero. I'm having a plaque made."
        ]
    };

    /* Occasionally stuck on the end. {n} is the number, {unit} is day/days or hour/hours. */
    const DAY_JABS = [
        "Only {n} more {unit} of this.",
        "{n} {unit} to go. You could just wait. Wild idea.",
        "You do realize it's only {n} more {unit}, right?",
        "{n} more {unit}. I'm counting. Obviously. It's a countdown."
    ];
    const HOUR_JABS = [
        "Only {n} more {unit} of this. I'll miss it. A little.",
        "It's down to hours now. {n}, to be exact. Hang in there.",
        "{n} {unit} left. You've made it this far."
    ];
    const FINAL_HOUR_JABS = [
        "Less than an hour to go. Stop guessing and go get comfortable.",
        "Minutes left. I'm almost off duty."
    ];

    /* Shake the box: the first lines play in order, then the late ones loop forever. {count} is allowed. */
    const SHAKE_OPENING_LINES = [
        "*rattle rattle* ...could be anything.",
        "*thunk* Hm. That narrows it down to everything.",
        "*suspicious silence*",
        "*jingle* That was me. I jingle. It's in the name.",
        "*something meows* ...kidding. Probably.",
        "*slosh* Kidding again. I just like saying 'slosh.'",
        "*rattle* Careful. You break it, you bought it. Wait. Someone already bought it.",
        "*tick tick tick* Relax. That's the countdown.",
        "*muffled giggling* Sorry. That was also me."
    ];
    const SHAKE_LATE_LINES = [
        "Shaking it harder does not make it Christmas Eve.",
        "*rattle rattle rattle* Still a mystery. Shocking.",
        "*the box has asked you to stop*",
        "*a tiny voice says 'put me down'* ...that was me. Again.",
        "Shake number {count}. The box is filing a complaint.",
        "*whoosh* That's the sound of your patience leaving.",
        "You've shaken it {count} times. It's a gift, not a snow globe.",
        "*thud* That was my jaw. {count} shakes. Honestly.",
        "*silence* The box is ignoring you now. I taught it that."
    ];

    const PLACEHOLDERS = [
        "A pony?",
        "Socks. It's socks, isn't it.",
        "Go on, guess.",
        "A vacuum? (It had better not be.)",
        "Type a guess. Regret it instantly.",
        "Diamonds? Dream big.",
        "Is it bigger than a breadbox?",
        "A puppy with a bow on it?",
        "Just say 'I give up.'",
        "A new car? Worth a shot.",
        "Coal? Be honest with yourself.",
        "Bribes accepted. (Not really.)",
        "Ask for a hint. See what happens.",
        "World peace?",
        "A candle. It's always a candle.",
        "Try 'pretty please.'"
    ];

    const TAUNTS = [
        "Still thinking? Take your time. I get paid by the hour.",
        "I can hear you thinking from in here.",
        "The box isn't going to guess itself.",
        "Go ahead. Type something. I dare you.",
        "I know what it is. Just thought I'd mention that.",
        "You could be guessing right now. Just saying.",
        "Tick tock. That's the countdown, not a hint.",
        "I'm not bored. Elves don't get bored. This is my resting face.",
        "Did you leave? I can't tell. I live in a website.",
        "Don't bother asking around. Everyone's been sworn to secrecy.",
        "Shaking the box won't help. It is funny to watch, though.",
        "It's okay to admit you're stumped.",
        "Psst. Want a hint? Ask nicely. I'll still say something useless.",
        "You've got that 'I'm about to snoop' look. Don't.",
        "I've been guarding this for ages. Longest shift of my life.",
        "Fun fact: I know and you don't. That's the whole fact."
    ];

    /*
     * k: always answered from the coy pool. k2: also answered from the coy pool, unless the guess names a
     * standsAlone category, or the match is just part of a wrong thing's own name (see leftoverCoyLevel).
     */
    const k = [
        0x0073dacf, 0x02c061c8, 0x05cd4d40, 0x06d36f3b, 0x0737556d, 0x0846a3f1, 0x08a3edae, 0x0ece333f,
        0x10019b30, 0x129734d8, 0x12d64457, 0x139980f4, 0x144371a4, 0x14c8cd84, 0x17359025, 0x182e3086,
        0x1846bd21, 0x187fa8a8, 0x18c08351, 0x1b7070b1, 0x1c024da7, 0x1ccfd311, 0x1dba4a75, 0x1df366ce,
        0x1e9bdb9d, 0x2168e207, 0x21ca7d0e, 0x245e0617, 0x25198332, 0x2a2d3522, 0x2ac492a9, 0x2c2aff06,
        0x2c5f5065, 0x2c79bb50, 0x2c7b8749, 0x2dd5200d, 0x30e0c215, 0x312e57e1, 0x321fa6ce, 0x33175f12,
        0x333d8b66, 0x3382db77, 0x346fd07e, 0x347b93e1, 0x377e0550, 0x3a24e054, 0x3a8e0ad0, 0x3f6f0841,
        0x42b5ddd7, 0x42c06b33, 0x4382f4a7, 0x45504145, 0x45ceb64e, 0x46e698dd, 0x4c07214c, 0x4c364d58,
        0x4d497df7, 0x4e84f469, 0x4ed4a149, 0x502ed7a2, 0x538a8365, 0x53b5c50a, 0x5539c888, 0x59596f09,
        0x5a506254, 0x5b33a4e1, 0x5bbf86b1, 0x5f53453e, 0x5ff612d4, 0x6032af47, 0x60de4f12, 0x6132b0da,
        0x63074328, 0x65bba5e8, 0x6764d59e, 0x67c0ae11, 0x6b8aa92d, 0x6bca202d, 0x73be0e1a, 0x73bf7cfe,
        0x75425ac4, 0x75876a79, 0x75d8402b, 0x7764eece, 0x777ae4ce, 0x7a1afe3a, 0x7a333165, 0x7a9c5f30,
        0x7c3abf74, 0x7cdfa7ea, 0x8066948f, 0x808dde5b, 0x84985194, 0x84e26853, 0x854273f4, 0x87f05176,
        0x88bed46b, 0x89f6572a, 0x8eefc029, 0x8f520cb8, 0x90c60c89, 0x91e54607, 0x9337236d, 0x936b8234,
        0x93fe6bae, 0x9543db46, 0x961ac526, 0x9774a84d, 0x9a368dea, 0x9b110b40, 0x9c464cb3, 0x9cd2ce63,
        0x9e048c56, 0x9edd84aa, 0x9fd1b38d, 0xa09c8d11, 0xa133dd74, 0xa144fc22, 0xa482265a, 0xa72b37ab,
        0xa7cdff94, 0xa9489efa, 0xaaa4d99a, 0xac4665e3, 0xacaeec70, 0xaedf55d8, 0xaff4a268, 0xb3afba8d,
        0xb3cd0eef, 0xb42cf30e, 0xb62aee83, 0xb6528446, 0xb6bebdb3, 0xb75f5ce5, 0xb8433968, 0xbb031261,
        0xbb6a90d4, 0xbc43a8c2, 0xbd173d18, 0xbd29c346, 0xbd2c3575, 0xbeeb585e, 0xc3300179, 0xc4e47bca,
        0xc59fb253, 0xccac0c36, 0xccc5a41c, 0xcfd143f3, 0xd01e5121, 0xd025adfa, 0xd0cc8c42, 0xd983fccc,
        0xdae3b260, 0xdb10ac1b, 0xdb69cd6a, 0xdc3905ad, 0xddc09649, 0xddcc483a, 0xe0805f02, 0xe1310830,
        0xe1ee7746, 0xe34e48ed, 0xe398b7d8, 0xe56793f8, 0xe622d9df, 0xe71dd455, 0xe96c45a6, 0xe98415fc,
        0xede9a31c, 0xedfb23fb, 0xee2f8168, 0xee39562d, 0xf0784475, 0xf1ba0416, 0xf32f8947, 0xf38ec422,
        0xf3f92042, 0xf45b05a8, 0xf48035cb, 0xf82d528f, 0xf8448569, 0xf8a3d47e, 0xf97d4060, 0xfcb0252f,
        0xfe2c9848, 0xfe4a2c47
    ];
    const k2 = [
        0x0028574b, 0x0053723c, 0x01922763, 0x040472d5, 0x0541798f, 0x07f017af, 0x088c6e51, 0x092e18e9,
        0x0ab55e51, 0x0b4ec68d, 0x0cda3d7f, 0x0d3a10b7, 0x0dc48142, 0x0e5e77a9, 0x10bc2abf, 0x1205ee1c,
        0x14349dc9, 0x151fe626, 0x168e61c5, 0x1705ad44, 0x17c93659, 0x1831ab6e, 0x185f5350, 0x1956cad4,
        0x1a15520b, 0x1a2e33ac, 0x1a50d48b, 0x1ed19037, 0x1faee677, 0x209a72ba, 0x222af732, 0x242ad65a,
        0x2445b259, 0x2451943b, 0x24ccef85, 0x251a0b55, 0x29839163, 0x299dfc40, 0x29c04700, 0x2a50edbb,
        0x2b3c411b, 0x2bf6e24a, 0x2c99c300, 0x2cb07a09, 0x2f54deed, 0x320cd231, 0x332e5b07, 0x33305ea7,
        0x33324a17, 0x33886745, 0x342e5c9a, 0x348f1364, 0x34d03e9c, 0x36a3f6b3, 0x3751e759, 0x3783f063,
        0x39804128, 0x39ababc4, 0x3a0ffee1, 0x3baaf4e6, 0x3bf6fb7a, 0x3c81636c, 0x3e3a90e8, 0x40148525,
        0x42158cfa, 0x4220774b, 0x4249d707, 0x43756428, 0x44bdae6e, 0x462e78f0, 0x46b3bd5a, 0x48ea3f7c,
        0x4a942b22, 0x4d5568ab, 0x4f329484, 0x5014c629, 0x50a29824, 0x50b2880f, 0x513297aa, 0x5212abee,
        0x5232993d, 0x545c5764, 0x54ea875b, 0x5920e8d9, 0x5a2e986c, 0x5a3c41c8, 0x5ae687fb, 0x5d5581db,
        0x5fb7b228, 0x5fd56df9, 0x604808e3, 0x609b3aaa, 0x61945d39, 0x61b88ed0, 0x63533de0, 0x63780eb9,
        0x63b75f31, 0x63d1452f, 0x63e2fef0, 0x645c7094, 0x6517b3e5, 0x65be5ea0, 0x671d388f, 0x674efda5,
        0x6d8b34d5, 0x6fa5405a, 0x6fc4b7cb, 0x70507c68, 0x709433ea, 0x70c8bcc9, 0x71ef5835, 0x72b54760,
        0x74e9d87e, 0x75f2c78b, 0x765d1cf0, 0x76b159a9, 0x775718f4, 0x78556c69, 0x78ec2c3e, 0x7acc3ae0,
        0x7b7a7318, 0x7d7eabcb, 0x7d7f64e1, 0x7d8c66dd, 0x7e202f96, 0x7e47596b, 0x809307da, 0x8145d8a7,
        0x82c1b59c, 0x848317f2, 0x84e9f1ae, 0x850cdb34, 0x867dc264, 0x86eaf5bc, 0x8782f8f5, 0x8790d2e8,
        0x87dd2676, 0x881d32f6, 0x88522b5c, 0x8a8e7dc8, 0x8a99b43e, 0x8aea81ed, 0x8f945d71, 0x8fe9147c,
        0x908684f9, 0x921e16b9, 0x92f1f329, 0x94809944, 0x96972cb0, 0x98611b43, 0x98b961d1, 0x99a81e86,
        0x99c6550a, 0x99d6137f, 0x9a6feaa8, 0x9ad1bb62, 0x9fe38977, 0xa229d2ec, 0xa2825d2f, 0xa2fd7d0c,
        0xa337374e, 0xa3c91014, 0xa454cf9e, 0xa4810d1f, 0xa4e529fd, 0xa6566617, 0xa724d673, 0xa754a1fe,
        0xa8971316, 0xa8abbf42, 0xa8f7fa72, 0xa90eae09, 0xab2f17ef, 0xac042cf8, 0xaf43982c, 0xb09ec4ca,
        0xb229ec1c, 0xb2de64bf, 0xb30adef2, 0xb479b42b, 0xb4816015, 0xb526ec40, 0xb5712015, 0xb6b40449,
        0xb77a84fc, 0xba1f82e1, 0xba4fb522, 0xbe35d2b9, 0xbff162e2, 0xc0dc1dac, 0xc2cbd863, 0xc39c911d,
        0xc4010fdf, 0xc50fe1cb, 0xc63b1e20, 0xca8b41ee, 0xcad6c55e, 0xcc628958, 0xcccb0055, 0xce3e2b9c,
        0xce7ce693, 0xd03d09da, 0xd0ae6839, 0xd0e788b5, 0xd123b6bb, 0xd472dc59, 0xd7dd249f, 0xd7e330f4,
        0xd94fed61, 0xde64e8a3, 0xdf9f8ff9, 0xdfa2efb1, 0xe29d1e2f, 0xe431ec13, 0xe631ef39, 0xe66176f9,
        0xe731f0cc, 0xe82c1624, 0xe82f77f6, 0xe94aebc3, 0xe9af39e2, 0xe9b35e81, 0xe9c99bb4, 0xea2f7b1c,
        0xeb2f7caf, 0xec2f7e42, 0xecfd9489, 0xee2c1f96, 0xef160523, 0xef878f6e, 0xefa8bbd7, 0xf0f10610,
        0xf1a0e4a5, 0xf35af51f, 0xf4743fb1, 0xf52d4dd6, 0xf69fb42e, 0xf9a15599, 0xf9c0cce8, 0xf9efa80a,
        0xfdc46812, 0xfe1cfd9b, 0xfe30d09f, 0xfe8fd133, 0xff5e8f93, 0xff9b174f
    ];

    const QUESTION_OPENERS = [
        "is", "isnt", "are", "arent", "am", "does", "doesnt", "do", "dont", "did", "didnt", "can", "cant", "could",
        "will", "wont", "would", "should", "shall", "has", "have", "what", "whats", "where", "wheres", "when", "why",
        "how", "hows", "which", "who", "whos", "whose"
    ];
    const FILLER_WORDS = ["a", "an", "the", "is", "it", "its"];
    const APOSTROPHES = ["'", "`", "\u2018", "\u2019"];
    const SPELLED_OUT = { "$": " dollars ", "&": " and " };
    const KEYBOARD_RUNS = [
        "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl", "qwer", "rtyu", "tyui", "yuio", "uiop", "zxcv", "xcvb",
        "cvbn", "vbnm", "lkjh", "kjhg", "jhgf", "fdsa", "poiu", "mnbv"
    ];

    /* ------------------------------------------------------------------
     * Text handling
     * ------------------------------------------------------------------ */
    let random = Math.random;
    const shuffleBags = new Map();

    function randomIndex(size) {
        const index = Math.floor(random() * size);
        return Math.min(Math.max(index, 0), size - 1);
    }

    function stemWord(word) {
        if (word.length <= 3) {
            return word;
        }
        let stem = word;
        if (stem.endsWith("ies")) {
            stem = stem.length === 4 ? stem.slice(0, 3) : stem.slice(0, -3) + "i";
        } else if (/(ss|sh|ch|x)es$/.test(stem)) {
            stem = stem.slice(0, -2);
        } else if (stem.endsWith("s") && !/(ss|us|is)$/.test(stem)) {
            stem = stem.slice(0, -1);
        }
        if (stem.length > 3) {
            if (stem.endsWith("ie")) {
                stem = stem.slice(0, -1);
            } else if (/[^aeiou]y$/.test(stem)) {
                stem = stem.slice(0, -1) + "i";
            }
        }
        return stem;
    }

    function isInvisibleCodePoint(codePoint) {
        return codePoint === 0x200d || (codePoint >= 0xfe00 && codePoint <= 0xfe0f) ||
            (codePoint >= 0x1f3fb && codePoint <= 0x1f3ff) || (codePoint >= 0xe0000 && codePoint <= 0xe007f);
    }

    /* Lowercases, strips punctuation, splits into words, and keeps emoji and other symbols as separate tokens. */
    function parseText(rawText) {
        const lowered = rawText.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const symbols = [];
        let letters = "";
        for (const character of lowered) {
            const codePoint = character.codePointAt(0);
            if (codePoint >= 0x2190) {
                if (!isInvisibleCodePoint(codePoint)) {
                    symbols.push(character);
                }
                letters += " ";
            } else if (!APOSTROPHES.includes(character)) {
                /* Apostrophes are skipped, so "don't" and "dont" are the same word. */
                letters += SPELLED_OUT[character] || character;
            }
        }
        const plainWords = letters.replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
        const words = plainWords.map((word) => word.replace(/([a-z])\1{2,}/g, "$1"));
        const stems = words.map(stemWord);
        return {
            plainWords: plainWords,
            words: words,
            stems: stems,
            symbols: symbols,
            paddedWords: " " + words.join(" ") + " ",
            paddedStems: " " + stems.join(" ") + " "
        };
    }

    function hashText(text) {
        let hash = 0x811c9dc5;
        for (let index = 0; index < text.length; index += 1) {
            hash ^= text.charCodeAt(index);
            hash = Math.imul(hash, 0x01000193) >>> 0;
        }
        return hash >>> 0;
    }

    const alwaysCoyHashes = new Set(k);
    const usuallyCoyHashes = new Set(k2);

    /* 2 = always coy, 1 = coy unless a wrong thing explains it, 0 = an ordinary guess. */
    function coyLevel(wordTokens, stemTokens, symbols) {
        let level = 0;
        const consider = function (text) {
            const hash = hashText(text);
            if (alwaysCoyHashes.has(hash)) {
                level = 2;
            } else if (level === 0 && usuallyCoyHashes.has(hash)) {
                level = 1;
            }
        };
        [wordTokens, stemTokens].forEach((tokens) => {
            for (let start = 0; start < tokens.length; start += 1) {
                for (let size = 1; size <= 3 && start + size <= tokens.length; size += 1) {
                    consider(tokens.slice(start, start + size).join(" "));
                }
            }
        });
        symbols.forEach(consider);
        return level;
    }

    /* Turns each category's trigger words into padded, normalized forms for whole-word matching. */
    function compileCategories(categories) {
        return categories.map((category) => ({
            id: category.id,
            lines: category.lines,
            beatsThings: Boolean(category.beatsThings),
            neverCoy: Boolean(category.neverCoy),
            shortOnly: Boolean(category.shortOnly),
            standsAlone: Boolean(category.standsAlone),
            triggers: category.words.map((phrase) => {
                const parsed = parseText(phrase);
                return {
                    words: parsed.paddedWords,
                    stems: parsed.paddedStems,
                    wordTokens: parsed.words,
                    stemTokens: parsed.stems,
                    size: parsed.words.length
                };
            }).filter((trigger) => trigger.size > 0)
        }));
    }

    const thingCategories = compileCategories(THING_CATEGORIES);
    const standAloneCategories = thingCategories.filter((category) => category.standsAlone);
    const thingTriggers = thingCategories.reduce((all, category) => all.concat(category.triggers), []);
    const chatCategories = compileCategories(CHAT_CATEGORIES);
    const questionCategory = chatCategories.find((category) => category.id === "questions");

    /* The category with the longest matching trigger wins; earlier categories win ties. */
    function findCategory(categories, parsed) {
        let best = null;
        let bestSize = 0;
        categories.forEach((category) => {
            if (category.shortOnly && parsed.words.length > SHORT_GUESS_WORDS) {
                return;
            }
            category.triggers.forEach((trigger) => {
                if (trigger.size > bestSize &&
                    (parsed.paddedWords.includes(trigger.words) || parsed.paddedStems.includes(trigger.stems))) {
                    best = category;
                    bestSize = trigger.size;
                }
            });
        });
        return best;
    }

    function matchesAt(tokens, start, phraseTokens) {
        return phraseTokens.every((token, offset) => tokens[start + offset] === token);
    }

    /* The coy level of whatever is left once every recognized wrong thing is blanked out of the guess. */
    function leftoverCoyLevel(parsed) {
        const blanked = parsed.words.map(() => false);
        thingTriggers.forEach((trigger) => {
            for (let start = 0; start + trigger.size <= parsed.words.length; start += 1) {
                if (matchesAt(parsed.words, start, trigger.wordTokens) ||
                    matchesAt(parsed.stems, start, trigger.stemTokens)) {
                    blanked.fill(true, start, start + trigger.size);
                }
            }
        });
        const keep = (token, index) => (blanked[index] ? "#" : token);
        return coyLevel(parsed.words.map(keep), parsed.stems.map(keep), parsed.symbols);
    }

    function isGibberishWord(word) {
        if (!/^[a-z]+$/.test(word)) {
            return false;
        }
        if (/^(.)\1{3,}$/.test(word)) {
            return true;
        }
        const stem = stemWord(word.replace(/([a-z])\1{2,}/g, "$1"));
        if (stem.length >= 4 && !/[aeiouy]/.test(stem)) {
            return true;
        }
        if (KEYBOARD_RUNS.some((run) => word.includes(run))) {
            return true;
        }
        return /[^aeiouy]{6,}/.test(word) || /[^aeiouyh]{5,}/.test(word);
    }

    function looksLikeGibberish(parsed) {
        return parsed.plainWords.some(isGibberishWord);
    }

    function looksLikeQuestion(parsed) {
        return parsed.words.length > 1 && QUESTION_OPENERS.includes(parsed.words[0]);
    }

    function memoryKey(parsed, rawText) {
        const meaningful = parsed.stems.filter((stem) => !FILLER_WORDS.includes(stem));
        const key = meaningful.concat(parsed.symbols).join(" ");
        return key || rawText.trim().toLowerCase();
    }

    function isRepeat(parsed, rawGuess, context) {
        if (!Array.isArray(context.previous) || context.previous.length === 0) {
            return false;
        }
        let earlier = context.previous;
        const lastIndex = earlier.length - 1;
        /* Be forgiving if the caller already added this guess to the list. */
        if (Number.isFinite(context.guessNumber) && earlier.length >= context.guessNumber &&
            earlier[lastIndex] === rawGuess) {
            earlier = earlier.slice(0, lastIndex);
        }
        const key = memoryKey(parsed, rawGuess);
        return earlier.some((earlierGuess) => {
            const earlierText = String(earlierGuess == null ? "" : earlierGuess);
            return memoryKey(parseText(earlierText), earlierText) === key;
        });
    }

    /* ------------------------------------------------------------------
     * Picking lines
     * ------------------------------------------------------------------ */

    /* Draws from a pool without repeating a line until every line in that pool has been used. */
    function drawLine(poolId, lines) {
        let bag = shuffleBags.get(poolId);
        if (!bag) {
            bag = { remaining: [], last: -1 };
            shuffleBags.set(poolId, bag);
        }
        if (bag.remaining.length === 0) {
            const order = lines.map((line, index) => index);
            for (let index = order.length - 1; index > 0; index -= 1) {
                const swapIndex = randomIndex(index + 1);
                const held = order[index];
                order[index] = order[swapIndex];
                order[swapIndex] = held;
            }
            const nextUp = order.length - 1;
            if (order.length > 1 && order[nextUp] === bag.last) {
                order[nextUp] = order[0];
                order[0] = bag.last;
            }
            bag.remaining = order;
        }
        const lineIndex = bag.remaining.pop();
        bag.last = lineIndex;
        return lines[lineIndex];
    }

    function drawFallback() {
        const mood = ["laugh", "mock", "no"][randomIndex(3)];
        return [mood, drawLine("fallback-" + mood, FALLBACK_LINES[mood])];
    }

    function drawCoy() {
        return drawLine("coy", COY_LINES);
    }

    /* Decides which [mood, text] line answers a non-empty guess. */
    function chooseLine(parsed, rawGuess, context) {
        if (isRepeat(parsed, rawGuess, context)) {
            return drawLine("repeat", REPEAT_LINES);
        }
        const level = coyLevel(parsed.words, parsed.stems, parsed.symbols);
        if (level === 2) {
            return drawCoy();
        }
        let thing = findCategory(thingCategories, parsed);
        if (level === 1) {
            const standAlone = findCategory(standAloneCategories, parsed);
            if (standAlone) {
                thing = standAlone;
            } else if (!thing || leftoverCoyLevel(parsed) > 0) {
                return drawCoy();
            }
        }
        const chat = findCategory(chatCategories, parsed);
        let pool = null;
        if (parsed.words.length === 0) {
            pool = { id: "symbols", lines: SYMBOL_LINES };
        } else if (rawGuess.trim().length > LONG_GUESS_LENGTH) {
            pool = { id: "long", lines: LONG_GUESS_LINES };
        } else if (chat && chat.beatsThings) {
            pool = chat;
        } else if (thing) {
            pool = thing;
        } else if (parsed.plainWords.join("").length === 1) {
            pool = { id: "single", lines: SINGLE_CHARACTER_LINES };
        } else if (chat) {
            pool = chat;
        } else if (looksLikeGibberish(parsed)) {
            pool = { id: "gibberish", lines: GIBBERISH_LINES };
        } else if (looksLikeQuestion(parsed)) {
            pool = questionCategory;
        }
        if (!(pool && pool.neverCoy) && random() < COY_CHANCE) {
            return drawCoy();
        }
        return pool ? drawLine(pool.id, pool.lines) : drawFallback();
    }

    /* ------------------------------------------------------------------
     * Dressing the line up
     * ------------------------------------------------------------------ */

    /* Her guess, tidied for quoting back: one line, no braces or angle brackets, at most 40 characters. */
    function quotableGuess(rawGuess) {
        let quote = rawGuess.replace(/[\u0000-\u001f\u007f{}<>]/g, " ").replace(/\s+/g, " ").trim();
        quote = quote.replace(/^["'\u2018\u2019\u201c\u201d]+|["'\u2018\u2019\u201c\u201d]+$/g, "");
        quote = quote.replace(/[\s.?!,;:]+$/g, "").trim();
        const characters = Array.from(quote);
        if (characters.length > QUOTED_GUESS_LIMIT) {
            quote = characters.slice(0, QUOTED_GUESS_LIMIT - 3).join("").trim() + "...";
        }
        return quote || "that";
    }

    function cleanName(name) {
        if (typeof name !== "string") {
            return DEFAULT_NAME;
        }
        const cleaned = Array.from(name.replace(/[\u0000-\u001f\u007f{}<>]/g, " ").replace(/\s+/g, " ").trim())
            .slice(0, 30).join("");
        return cleaned || DEFAULT_NAME;
    }

    function capitalize(text) {
        const characters = Array.from(text);
        return characters.length ? characters[0].toUpperCase() + characters.slice(1).join("") : text;
    }

    function fillSlots(text, slots) {
        return text.replace(/\{(\w+)\}/g, (slot, key) => (
            Object.prototype.hasOwnProperty.call(slots, key) ? String(slots[key]) : ""
        ));
    }

    function plural(count, singular) {
        return count === 1 ? singular : singular + "s";
    }

    /* A jab about how long is left, or "" if the caller gave no usable time. */
    function timeJab(context) {
        let days = Number(context.daysLeft);
        const hours = Number(context.hoursLeft);
        const hasDays = context.daysLeft != null && Number.isFinite(days);
        const hasHours = context.hoursLeft != null && Number.isFinite(hours);
        if (!hasDays && !hasHours) {
            return "";
        }
        if (!hasDays) {
            days = hours / 24;
        }
        if (days >= 1) {
            const wholeDays = Math.floor(days);
            return fillSlots(drawLine("jab-days", DAY_JABS), { n: wholeDays, unit: plural(wholeDays, "day") });
        }
        if (!hasHours || hours <= 0) {
            return "";
        }
        if (hours < 1) {
            return drawLine("jab-final", FINAL_HOUR_JABS);
        }
        const wholeHours = Math.floor(hours);
        return fillSlots(drawLine("jab-hours", HOUR_JABS), { n: wholeHours, unit: plural(wholeHours, "hour") });
    }

    function respond(guess, ctx) {
        const context = ctx && typeof ctx === "object" ? ctx : {};
        const rawGuess = typeof guess === "string" ? guess : String(guess == null ? "" : guess);
        const slots = { name: cleanName(context.name), guess: "that", Guess: "That" };

        if (!rawGuess.trim()) {
            const emptyLine = drawLine("empty", EMPTY_LINES);
            return { mood: emptyLine[0], text: fillSlots(emptyLine[1], slots) };
        }

        slots.guess = quotableGuess(rawGuess);
        slots.Guess = capitalize(slots.guess);

        const line = chooseLine(parseText(rawGuess), rawGuess, context);
        const mood = MOODS.includes(line[0]) ? line[0] : "mock";
        let text = fillSlots(line[1], slots);

        const milestone = Object.prototype.hasOwnProperty.call(MILESTONE_LINES, context.guessNumber) ?
            MILESTONE_LINES[context.guessNumber] : null;
        if (milestone) {
            text = drawLine("milestone-" + context.guessNumber, milestone) + " " + text;
        } else if (random() < TIME_JAB_CHANCE) {
            const jab = timeJab(context);
            if (jab) {
                text = text + " " + jab;
            }
        }
        return { mood: mood, text: text };
    }

    function shake(count) {
        const requested = Math.floor(Number(count));
        const shakes = Number.isFinite(requested) && requested >= 1 ? requested : 1;
        const line = shakes <= SHAKE_OPENING_LINES.length ?
            SHAKE_OPENING_LINES[shakes - 1] :
            SHAKE_LATE_LINES[(shakes - SHAKE_OPENING_LINES.length - 1) % SHAKE_LATE_LINES.length];
        return fillSlots(line, { count: shakes });
    }

    const GiftGuesser = {
        respond: respond,
        shake: shake,
        placeholders: PLACEHOLDERS,
        taunts: TAUNTS,
        _setRandom: function (randomSource) {
            random = typeof randomSource === "function" ? randomSource : Math.random;
            shuffleBags.clear();
        }
    };

    if (typeof window !== "undefined") {
        window.GiftGuesser = GiftGuesser;
    }
    if (typeof module !== "undefined") {
        module.exports = GiftGuesser;
    }
}());
