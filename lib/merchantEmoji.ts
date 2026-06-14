/**
 * Pick an emoji that matches a purchase, using its merchant name + raw
 * description first, then the bank's category, then a receipt fallback.
 * First matching rule wins. Refund credits are handled by the caller (↩️).
 */
type Rule = [RegExp, string];

// Specific merchant / keyword rules, ordered most-specific first.
const RULES: Rule[] = [
  [/starbucks|dunkin|peet|coffee|caf[eé]\b|espresso|latte|blue bottle|philz/, "☕"],
  [/chipotle|qdoba|taco|burrito|moe'?s/, "🌯"],
  [/mcdonald|burger|wendy|five guys|shake shack|in.?n.?out|whataburger|culver/, "🍔"],
  [/pizza|domino|papa john|little caesar|sbarro|blaze/, "🍕"],
  [/sushi|ramen|noodle|\bthai\b|\bpho\b|poke|teriyaki|panda express|hibachi/, "🍜"],
  [/uber eats|doordash|grubhub|postmates|seamless|caviar|deliveroo/, "🥡"],
  [/donut|bakery|krispy/, "🍩"],
  [/ice cream|cold stone|baskin|dairy queen|frozen yogurt|froyo/, "🍦"],
  [/\bbar\b|\bpub\b|tavern|brewery|brewing|liquor|wine|\bbeer\b|spirits|saloon/, "🍺"],
  [/restaurant|grill|kitchen|bistro|diner|eatery|steakhouse|cantina|food & drink|dining/, "🍽️"],
  [/whole ?foods|wholefds|trader joe|safeway|kroger|aldi|wegmans|publix|ralphs|sprouts|grocer|supermarket|food market|groceries/, "🛒"],
  [/amazon|amzn/, "📦"],
  [/target|walmart|costco|sam'?s club|\bbj'?s\b|dollar (tree|general)|kohl|best buy/, "🛍️"],
  [/\buber\b|\blyft\b|taxi|\bcab\b|rideshare/, "🚗"],
  [/shell|chevron|exxon|mobil|\bbp\b|arco|marathon|citgo|sunoco|valero|\bgas\b|fuel|petrol/, "⛽"],
  [/delta|united|american air|southwest|jetblue|alaska air|spirit air|airline|airways|\bflight\b|airport/, "✈️"],
  [/hotel|motel|airbnb|\binn\b|resort|marriott|hilton|hyatt|booking\.com|expedia|vrbo/, "🏨"],
  [/netflix|hulu|disney|\bhbo\b|\bmax\b|peacock|paramount|cinema|movie|theat(er|re)|\bamc\b|fandango/, "🎬"],
  [/spotify|apple music|pandora|tidal|soundcloud/, "🎵"],
  [/playstation|xbox|nintendo|\bsteam\b|gamestop|twitch|epic games/, "🎮"],
  [/cvs|walgreens|rite aid|pharmacy|\bdrug\b|clinic|hospital|medical|dental|\brx\b/, "💊"],
  [/\bgym\b|fitness|equinox|crossfit|yoga|pilates|peloton/, "🏋️"],
  [/nike|adidas|lululemon|h&m|zara|uniqlo|\bgap\b|old navy|nordstrom|macy|clothing|apparel|fashion/, "👕"],
  [/sephora|ulta|\bsalon\b|\bspa\b|barber|beauty|cosmetic/, "💄"],
  [/apple store|microsoft|electronic|geek squad|newegg/, "💻"],
  [/petco|petsmart|chewy|\bvet\b|\bpet\b/, "🐾"],
  [/barnes|bookstore|\bbooks?\b|kindle/, "📚"],
  [/\brent\b|mortgage|landlord|property|leasing|housing/, "🏠"],
  [/comcast|xfinity|at&t|verizon|t-mobile|sprint|internet|wireless|\bphone\b/, "📶"],
  [/electric|\bpg&e\b|utility|utilities|\bwater\b|\bpower\b|\benergy\b/, "💡"],
  [/insurance|geico|allstate|state farm|progressive/, "🛡️"],
  [/parking|garage|\btoll\b|transit|\bmetro\b|subway/, "🅿️"],
  [/usps|fedex|\bups\b|postal|shipping/, "📮"],
  [/tuition|university|college|\bschool\b|udemy|coursera|education/, "🎓"],
  [/charity|donation|donate|gofundme|red cross/, "❤️"],
  [/venmo|cash app|paypal|zelle/, "💸"],
];

// Bank-category fallbacks (Chase / common labels).
const CATEGORY: Rule[] = [
  [/food & drink|restaurant|dining/, "🍽️"],
  [/grocer/, "🛒"],
  [/travel/, "✈️"],
  [/shopping|merchandise/, "🛍️"],
  [/\bgas\b|automotive|transport/, "⛽"],
  [/entertainment/, "🎬"],
  [/health|wellness|medical/, "💊"],
  [/bills|utilities/, "💡"],
  [/\bhome\b|\brent\b/, "🏠"],
  [/personal|\bcare\b/, "🧴"],
  [/education/, "🎓"],
  [/fees|adjustment|financial/, "🏦"],
];

export function merchantEmoji(
  merchant: string,
  category?: string | null,
  raw?: string | null,
): string {
  const hay = `${merchant} ${raw ?? ""}`.toLowerCase();
  for (const [re, emoji] of RULES) if (re.test(hay)) return emoji;
  const cat = (category ?? "").toLowerCase();
  if (cat) for (const [re, emoji] of CATEGORY) if (re.test(cat)) return emoji;
  return "🧾";
}
