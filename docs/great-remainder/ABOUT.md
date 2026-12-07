# The Great Remainder: about the game

A stage magician asks you to think of a number, asks for three remainders, and throws your number back to you
across the theatre like a boomerang. Then the curtain opens on the brass gear machine that does the trick, and the
magician teaches you to do it yourself.

## The game

You pick tonight's magician at the stage door: Madame Vesper in crimson and gold, The Old Professor with his
starry cape, or Kit Marigold, the youngest name on the bill. Then you open the book of tricks.

Every trick comes in three parts. In **the Show**, the magician performs it on you: you think of a number from 1 to
104, set three brass dials to its remainders by 3, 5 and 7, and after a drum roll the number flies out of the dials
in a gold-dusted arc and lands on a card in the magician's raised hand, while the poster's own title turns into
your number. In **the Reveal**, the curtain parts on a cabinet of three meshing gears. You turn the crank and watch
each gear quietly work out a remainder, until the trick makes sense with your own number. In **the Apprentice**
track the roles swap: the audience calls out remainders, and you name their number, first with the gears to help,
then without.

Then three more tricks. In **Mind Cards** the magician holds up six cards of numbers and you only say yes or no:
is your number on this one? The cards fan out, the ones that know your number flare gold, the gold pours into a
brass combination lock, and the lock springs open on your number. Behind the curtain: binary, the counting every
computer does.

**The Undo Machine** is a board of brass pipes and glass bulbs. You take a number through six sums in private and
say only where you ended up; the magician throws a lever, the liquid runs uphill through every valve, each valve
turns over to the sum that undoes it, and your number bobs up out of the funnel. It comes from a second 1978
program, and its 1978 version is in the show too, with a bolt of lightning typed out of the letter X.

In **21 Cards** twenty-one curiosities of our own (an owl, a teacup, a kite, a pocket watch…) fly out onto three
velvet banners. You remember one and point at its column, three times, and it rises out of the very middle of the
pile. The Reveal counts the card's place in threes, and the Apprentice track lets you send a card to any place in
a pile of 27, the way the mathematician Joseph Gergonne worked out in 1813.

The finale is **The Liar's Gear**. Five volunteers each hold a gear, and one of them may lie. The machine whirrs,
every gear stops dead, the lied-to gear glows red, and the magician spins round and points into the house. Then you
learn how two spare gears make a lie impossible to hide.

Once you have mastered a trick, **Speed Apprentice** puts it against a ninety-second clock alongside every other
trick you know. And **Perform** turns the screen into the apparatus itself, for a real audience in the room: the
dials, the six cards or the twenty-one, with a crib only you can see while you hold Shift.

## What's new

- A magic show in the style of a 1900s lithograph poster, drawn entirely in code, with a choice of three magicians.
- The book of tricks: Boomerang, Mind Cards, The Undo Machine, 21 Cards and The Liar's Gear now; the 1089 trick
  and Doomsday to come.
- Mind Cards' brass combination lock, the Undo Machine's pipes that run uphill, and a deck of curiosities dealt onto
  velvet banners, all drawn in code.
- The gear machine: real meshing gears with involute teeth, a crank you can turn by hand, and pointers that read
  remainders.
- **Mind Duel**: the magician hides a number up to 1,000 and you ask for remainders until you can name it.
- **Daily Riddle**: one remainder riddle a day, in the manner of a 1,500-year-old Chinese arithmetic book.
- **Speed Apprentice**: every trick you've mastered, against the clock, at three speeds.
- **Perform**: the apparatus full screen for a live audience, with a secret crib.
- **1978 mode**: the original program on a teletype, with every quirk; and the Undo Machine's 1978 version, missing
  line and all.

The full list is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

## The original

*Nicoma* was a 28-line BASIC program from Creative Computing of Morristown, New Jersey. It asked you to think of a
number from 1 to 100, asked for its remainders by 3, 5 and 7, announced that it was thinking, and named your number.
Then it asked whether it was right, and if you said no, it told you your arithmetic must be wrong. It never stopped
by itself.

The Undo Machine's chain comes from a second 51-line Creative Computing listing. It undid six sums with a single
line of arithmetic, and it was presented by a host character built on an ethnic stereotype. We kept the arithmetic
and the quirks, and removed the character completely.

## Who made it

The listing names Creative Computing and no author, and carries no date. We give the year as 1978, as the project's
brief does; we have not confirmed it from a dated printing.

## Where it went

Programs like this travelled as printed listings in books and magazines, typed in by hand by readers on whatever
BASIC their machine had. Our copy is a plain-text listing in the collection this project ports from.

## Facts and trivia

- The program's "Let me think a moment" is an empty loop that counts to 1,500 doing nothing. The answer is worked
  out after the pause and takes no time at all.
- The trick works for every number from 0 to 104, not just the 1 to 100 the program asks for: 3 × 5 × 7 = 105, and
  105 leaves the same remainders as 0.
- 70, 21 and 15 are the magic weights. 70 leaves 1 when divided by 3 and nothing when divided by 5 or 7; 21 does the
  same for 5, and 15 for 7.
- Tell the 1978 program the remainders 0, 5 and 0 and it says your number was 105, a number its own trick can never
  give. Tell it a negative remainder and it names a negative number.
- Of the numbers from 1 to 100, only 22, 47, 72 and 97 go through the Undo Machine's six sums without turning into a
  decimal on the way.
- The 1978 program behind the Undo Machine jumps to line 500 when you agree with it, but its listing has no line
  500. Agree, and it stops with an error.
- The 21-card trick is base three in disguise: three deals of three columns can tell 27 places apart, and putting
  the chosen column in the middle each time levels one digit of the card's distance from the middle.
- The program credits the puzzle to the *Arithmetica* of Nicomachus, AD 90. Nicomachus wrote an *Introduction to
  Arithmetic*, and we could not find the puzzle in it. The oldest version we know is in the Chinese *Sunzi
  Suanjing* (3rd to 5th century AD): things counted by threes leave 2, by fives 3, by sevens 2. The answer, using the
  same 70, 21 and 15, is 23.

## Sources

- The 1978 listing, read line by line; see [NOTES.md](NOTES.md) for every behaviour and how it was checked.
- *Sunzi Suanjing*, volume 3, problem 26, as given by ProofWiki ("Sun Tzu Suan Ching/Examples/Example 2") and by
  Britannica's entry "Chinese remainder theorem".
- Oliver Knill, *A Multivariable Chinese Remainder Theorem*, arXiv:1206.5114, on the Nicomachus attribution.
- The second 1978 listing (`CHIEF.BAS`), read for its arithmetic.
- J. D. Gergonne, "Recherches sur un tour de cartes", *Annales de mathématiques pures et appliquées* 4 (1813–1814),
  as described by Ethan Bolker, "Gergonne's card trick, positional notation, and radix sort".
