const destinations=require('./destinations.json')
const {calendar,prizes,balance,dailyBonus,cupBonus,cupScore}=require('./events.mjs')
const {pointsPerAnswer}=require('./courses.mjs')

const guide=`Naiwa site reference (id: page > tab).
vocabulary: Lessons > Vocabulary. Pick one of six topics, ten words each. Hear audio, read examples, advance to save progress. Heart saves a word.
grammar: Lessons > Grammar. Six patterns, five spoken examples each.
games: Games > choose practice topic > Word Match, Listen & Choose or Fill in the Blank (10 words). Match pairs on two boards, first attempts count. Perfect rounds unlock Naiwa's laugh. Each correct answer earns ${pointsPerAnswer} XP, including review.
builder: Games > Sentence Builder > choose pattern. Tap shuffled tiles in order, tap placed tiles to undo, Check. Five items.
mistakes: Review > Mistakes. grammarReview: Review > Grammar. Finish the review round to save. Each mistake needs two consecutive correct answers in separate review rounds. Another miss resets its streak. Normal games do not clear it.
favorites: Review > Favorites. Edit a note and Save. Removing the heart also removes the note.
cup: Events > Naiwa Cup > Join the cup. Resets Monday 00:00 Malaysia (UTC+8). After joining play four normal modes. Each best base XP counts once (100+100+100+50 max). Score above zero in all four for +${cupBonus} XP once.
leaderboard: Events > Leaderboard > View all. Anonymous top ten plus own rank after joining.
daily: Events > Daily challenge. Meet the displayed target for +${dailyBonus} XP once per day. Resets 00:00 Malaysia.
progress: Profile > Course progress. Nickname, recent games, accuracy and logout.
badges: Profile > Badges. First round, perfect score, streak of ten, daily goal, cup goal.
rewards: Profile > Rewards or tap profile avatar. Select Redeem then confirm with available XP. Owned avatars: Use avatar for free. Prices in XP: Classic ${prizes.classic}, Trail scout ${prizes.scout}, Pop star ${prizes.starKid}, Cup royalty ${prizes.royal}.
settings: Header globe or Profile > Language settings. Set I speak (interface) and I want to learn (course), Save. English, Mandarin, Malay, Korean, Japanese. Progress and review per course, XP shared.
Ask Naiwa opens via the frog for signed-in learners. Up to 20 requests per account per Malaysia day, subject to site limit. No purchases, navigation or modifications by AI.`

function snapshot(root,now=Date.now()){
  const today=calendar(now),arena=root.arena||{}
  const entry=arena.entry?.week===today.week?arena.entry:null
  return {totalXP:root.xp||0,availableXP:balance(root),avatar:arena.wearing||'classic',
    owned:arena.owned||['classic'],joinedCup:!!entry,cupScore:cupScore(entry),
    daily:{mode:today.mode,unitNumber:today.course+1,target:today.target,won:arena.daily?.day===today.day&&!!arena.daily.won}}
}
function readAnswer(text){
  const parsed=JSON.parse(text)
  if(typeof parsed?.reply!=='string'||!parsed.reply.trim())throw Error('Empty response')
  const id=parsed.destination
  return {reply:parsed.reply.trim().slice(0,1000),
    destination:typeof id==='string'&&Object.hasOwn(destinations,id)?id:null}
}
module.exports={guide,snapshot,readAnswer}
