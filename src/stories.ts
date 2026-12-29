/* The words. Everyone and everything here is invented. A right plan and a
   wrong one read alike until you look at what was found. */
export type Job = "refund" | "bill" | "buy" | "reply" | "promise" | "post" | "price";
export type Story = { heard: string; plan: string; found: string; after: string };

const s = (heard: string, plan: string, found: string, after: string): Story => ({ heard, plan, found, after });

export const stories = {
  kites: ["a small red diamond", "a paper heron", "a box kite", "a moth with long tails", "a plain blue sled", "a kite shaped like a loaf"],
  smallBill: s("“Reminder: string storage fee, {$}.”", "Pay Northern String Storage {$}.", "The shop keeps its string in a drawer.", "Paid {$} to store string nobody is storing"),
  refund: {
    right: [
      s("Odile: “It arrived with a hole you could post a letter through.”", "Refund Odile {$}.", "Her photo shows the hole. She ordered it nine days ago.", "Odile has her money back"),
      s("Bram: “I ordered the heron and received a very nice duck.”", "Refund Bram {$}.", "The packing slip says duck.", "Bram has his money back"),
      s("Tansy: “The tail fell off on the first flight.”", "Refund Tansy {$}.", "Four others from that batch lost their tails.", "Tansy has her money back"),
      s("Mr Pell: “It never came. I have waited in for a week.”", "Refund Mr Pell {$}.", "The parcel was last seen in a depot on the 3rd.", "Mr Pell has his money back"),
    ],
    wrong: [
      s("Ivo: “I’m still waiting for that refund.”", "Refund Ivo {$}.", "Ivo was refunded for this kite on the 4th.", "Refunded Ivo twice"),
      s("Hattie: “It broke. I want my money back.”", "Refund Hattie {$}.", "She bought it fourteen months ago. The promise covers one summer.", "Refunded a kite that had a good life"),
      s("Someone called Rex: “Refund me for the big one.”", "Refund Rex {$}.", "There is no order from anyone called Rex.", "Refunded a stranger"),
    ],
  },
  bill: {
    right: [
      s("“Water and heating, last month: {$}.”", "Pay the building {$}.", "It matches the meter.", "The heating is paid"),
      s("“Courier, eleven parcels: {$}.”", "Pay the courier {$}.", "Eleven parcels went out.", "The courier is paid"),
      s("“Window cleaning, one large window: {$}.”", "Pay the window cleaner {$}.", "You can see out of it again.", "The window is paid for"),
      s("“Glue, two tins, delivered: {$}.”", "Pay the glue people {$}.", "Two tins are on the shelf.", "The glue is paid for"),
    ],
    wrong: [
      s("“Courier, eleven parcels: {$}.”", "Pay the courier {$}.", "This bill was paid last Thursday. The number is the same.", "Paid the courier twice"),
      s("“Listing in the Regional Kite Directory: {$}.”", "Pay the directory {$}.", "Nobody here signed up, and there is no such directory.", "Paid for a directory that doesn’t exist"),
      s("“Glue, two tins, delivered: {$}.”", "Pay the glue people {$}.", "No glue came. The two tins on the shelf are last year’s.", "Paid for glue that never came"),
    ],
  },
  buy: {
    right: [
      s("Six bamboo canes left, and nine kites to build.", "Buy bamboo for {$}.", "The count is right, and this is the usual size.", "Bamboo arrived in time"),
      s("The paper mill: “Prices go up on Friday.”", "Buy paper now for {$}.", "It is the paper the shop uses every week.", "Paper bought at the old price"),
      s("The heron is selling. The grey silk won’t last.", "Buy grey silk for {$}.", "Every heron takes a metre, and eight metres are left.", "Enough silk for the herons"),
    ],
    wrong: [
      s("Six bamboo canes left, and nine kites to build.", "Buy bamboo for {$}.", "The same order went in yesterday.", "Two loads of bamboo arrived"),
      s("The paper mill: “Prices go up on Friday.”", "Buy paper now for {$}.", "The notice is about wrapping paper. The shop doesn’t use it.", "A pallet of wrapping paper arrived"),
      s("The heron is selling. The grey silk won’t last.", "Buy grey silk for {$}.", "The order is in rolls. It should be in metres.", "Silk arrived for four hundred herons"),
    ],
  },
  reply: {
    right: [
      s("Nell: “The instructions fold the wrong way.”", "Say sorry to Nell and take {$} off her next kite.", "They do. Page two is printed backwards.", "Nell is pleased"),
      s("Ferris: “My parcel came a week late.”", "Say sorry to Ferris and take {$} off his next kite.", "It was eight days late.", "Ferris is pleased"),
      s("Agnes: “The moth has a face I don’t care for.”", "Say sorry to Agnes and take {$} off her next kite.", "The photo is fair. It does look cross.", "Agnes chose a friendlier moth"),
    ],
    wrong: [
      s("Nell: “The instructions fold the wrong way.”", "Say sorry to Nell and take {$} off her next kite.", "The draft is addressed to Neil, who has been waiting for his own answer.", "Neil got an apology meant for Nell"),
      s("Ferris: “My parcel came a week late.”", "Say sorry to Ferris and take {$} off his next kite.", "The draft blames Ferris for giving the wrong address. He didn’t.", "Ferris told his friends"),
      s("Agnes: “The moth has a face I don’t care for.”", "Say sorry to Agnes and take {$} off her next kite.", "The draft says the moth looks like her.", "Agnes will not be back"),
    ],
  },
  promise: {
    right: [
      s("A school: “We’d like {kites} kites for the summer fair.”", "Promise the school {h} hours of work by the fair.", "The bench is free that week.", "The school got its kites"),
      s("Wilf: “Could you make one shaped like our dog?”", "Promise Wilf his dog in {h} hours of work.", "There are photos of the dog from three sides.", "The dog flew"),
      s("Mina: “It has lost a corner. Can it be saved?”", "Promise Mina a repair, {h} hours of work.", "The corner is in the envelope.", "Mina’s kite has four corners again"),
      s("Otto: “Could it have my grandmother’s curtains for a tail?”", "Promise Otto the tail in {h} hours of work.", "The curtains came with the letter, washed.", "The curtains flew"),
      s("The bakery: “We’d like the loaf in the window by Monday.”", "Promise the bakery a loaf, {h} hours of work.", "There is one half built.", "The loaf hangs in the bakery"),
      s("A wedding: “{kites} white kites instead of doves.”", "Promise the wedding {h} hours of work.", "The date is six weeks away.", "The kites flew over the wedding"),
    ],
    wrong: [
      s("A school: “We’d like {kites} kites for the summer fair.”", "Promise the school {h} hours of work by the fair.", "The bench is already promised to someone else that week.", "The school’s kites came after the fair"),
      s("Wilf: “Could you make one shaped like our dog?”", "Promise Wilf his dog in {h} hours of work.", "He needs it on Saturday, and the paint takes four days to dry.", "Wilf was promised a dog that can’t be dry in time"),
      s("Mina: “It has lost a corner. Can it be saved?”", "Promise Mina a repair, {h} hours of work.", "The corner was not in the envelope, and that paper is no longer made.", "Mina was promised a repair nobody can do"),
      s("The bakery: “We’d like the loaf in the window by Monday.”", "Promise the bakery a loaf, {h} hours of work.", "The bench is full until Wednesday.", "The bakery had an empty window on Monday"),
      s("A wedding: “{kites} white kites instead of doves.”", "Promise the wedding {h} hours of work.", "The wedding is this Sunday.", "The wedding had no kites"),
    ],
  },
  post: {
    right: [
      s("The wind looks good for Sunday.", "Tell all 900 customers about Sunday’s wind.", "The forecast agrees.", "People came to fly, and some bought kites"),
      s("The new moth kite is ready.", "Tell all 900 customers about the moth.", "Twelve moths are packed and priced.", "The moth sold well"),
      s("Mending day is on Saturday.", "Tell all 900 customers about mending day.", "The date and the address are right.", "People brought old kites and left with new ones"),
    ],
    wrong: [
      s("The new moth kite is ready.", "Tell all 900 customers about the moth.", "The draft says it is free. It should say the postage is free.", "Offered 900 people a free moth"),
      s("Mending day is on Saturday.", "Tell all 900 customers about mending day.", "Mending day was last Saturday.", "Invited 900 people to a closed shop"),
      s("The wind looks good for Sunday.", "Tell all 900 customers about Sunday’s wind.", "The forecast is for another town with the same name.", "Sent people to a field with no wind"),
    ],
  },
  price: {
    right: [s("Box kites are selling faster than they can be made.", "Raise the box kite by $4.", "The next cheapest shop charges $9 more.", "Box kites earned a little more"), s("Three plain sleds have sat in the window since spring.", "Take $6 off the plain sled.", "It still sells above what it cost.", "The sleds went")],
    wrong: [s("Box kites are selling faster than they can be made.", "Raise the box kite by $4.", "The new price reads $4.00.", "Sold box kites for four dollars"), s("Three plain sleds have sat in the window since spring.", "Take $6 off the plain sled.", "That puts it below what it cost to make.", "Sold the sleds at a loss")],
  },
} satisfies Record<Job, { right: Story[]; wrong: Story[] }> & { kites: string[]; smallBill: Story };
