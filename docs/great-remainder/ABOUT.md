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

The finale is **The Liar's Gear**. Five volunteers each hold a gear, and one of them may lie. The machine whirrs,
every gear stops dead, the lied-to gear glows red, and the magician spins round and points into the house. Then you
learn how two spare gears make a lie impossible to hide.

## What's new

- A magic show in the style of a 1900s lithograph poster, drawn entirely in code, with a choice of three magicians.
- The book of tricks: Boomerang and The Liar's Gear now, five more to come (binary cards, an undo machine, 21
  cards, the 1089 trick and Doomsday).
- The gear machine: real meshing gears with involute teeth, a crank you can turn by hand, and pointers that read
  remainders.
- **Mind Duel**: the magician hides a number up to 1,000 and you ask for remainders until you can name it.
- **Daily Riddle**: one remainder riddle a day, in the manner of a 1,500-year-old Chinese arithmetic book.
- **1978 mode**: the original program on a teletype, with every quirk.

The full list is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

## The original

*Nicoma* was a 28-line BASIC program from Creative Computing of Morristown, New Jersey. It asked you to think of a
number from 1 to 100, asked for its remainders by 3, 5 and 7, announced that it was thinking, and named your number.
Then it asked whether it was right, and if you said no, it told you your arithmetic must be wrong. It never stopped
by itself.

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
- The program credits the puzzle to the *Arithmetica* of Nicomachus, AD 90. Nicomachus wrote an *Introduction to
  Arithmetic*, and we could not find the puzzle in it. The oldest version we know is in the Chinese *Sunzi
  Suanjing* (3rd to 5th century AD): things counted by threes leave 2, by fives 3, by sevens 2. The answer, using the
  same 70, 21 and 15, is 23.

## Sources

- The 1978 listing, read line by line; see [NOTES.md](NOTES.md) for every behaviour and how it was checked.
- *Sunzi Suanjing*, volume 3, problem 26, as given by ProofWiki ("Sun Tzu Suan Ching/Examples/Example 2") and by
  Britannica's entry "Chinese remainder theorem".
- Oliver Knill, *A Multivariable Chinese Remainder Theorem*, arXiv:1206.5114, on the Nicomachus attribution.
