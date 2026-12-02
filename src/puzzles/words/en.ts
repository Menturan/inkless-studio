import type { WordTopic } from './topics';

/** English built-in words, one `word|clue` per line (hand-written). */
export const EN_WORD_DATA: Record<Exclude<WordTopic, 'mixed'>, string> = {
  animals: `
dog|Barks and wags its tail
cat|Purrs and chases mice
horse|An animal you can ride
goat|Has a beard and eats grass
pig|Pink farm animal that oinks
sheep|Gives us wool
cow|Gives us milk
rabbit|Long ears, loves carrots
fox|Red and bushy-tailed, lives in the woods
wolf|Howls at the moon
bear|Big and furry, sleeps all winter
moose|Giant deer with wide antlers
deer|Forest animal with antlers
mouse|Small and squeaky, the cat chases it
rat|Rodent with a long tail
snake|Slithers along with no legs
frog|Hops and croaks in the pond
fish|Swims and breathes with gills
shark|Fish with sharp teeth
whale|The biggest animal in the sea
seal|Swims in the sea and has whiskers
owl|Bird that hoots at night
eagle|Big bird with sharp eyes
crow|Black bird that caws
duck|Swims on the pond and quacks
goose|Big bird that honks
hen|Lays eggs on the farm
rooster|Crows in the morning
butterfly|Insect with colourful wings
ant|Tiny and hard-working
spider|Spins a web and has eight legs
lion|Big cat with a mane
tiger|Big cat with stripes
monkey|Climbs trees and eats bananas
elephant|Has a long trunk
giraffe|Has a very long neck
hedgehog|Spiky animal that rolls into a ball
squirrel|Hides nuts and climbs trees
turtle|Slow animal with a shell
zebra|Striped like a horse
panda|Black and white bear
`,
  food: `
bread|Baked from flour, toast is made of it
butter|Spread on bread
cheese|Yellow, made from milk
milk|White drink from cows
egg|Laid by a hen
sausage|Grilled and eaten in a bun
pasta|Spaghetti is one kind
rice|Small white grains cooked in water
soup|Hot and eaten with a spoon
pizza|Round with cheese and tomato
cake|Sweet, with candles on a birthday
cookie|Sweet baked treat
apple|Red or green fruit
pear|Sweet fruit, thin at the top
banana|Yellow fruit with a peel
orange|Round, juicy fruit
lemon|Sour yellow fruit
strawberry|Small red berry with seeds outside
carrot|Orange root, rabbits love it
potato|Chips are made from it
tomato|Red and found in ketchup
cucumber|Long, green and crunchy
onion|Makes you cry when you cut it
salad|Green leaves in a bowl
chicken|Bird we eat roasted
pancake|Thin and flat, flipped in a pan
waffle|Crispy with square dents
chocolate|Sweet brown treat
candy|Sweets
juice|Squeezed from fruit
yogurt|Creamy and made from milk
porridge|Warm oats for breakfast
honey|Sweet food made by bees
jam|Fruit spread for sandwiches
melon|Big, round and juicy
grapes|Small fruits that grow in bunches
peas|Little green balls in a pod
popcorn|Corn that pops in the heat
sandwich|Filling between two slices of bread
`,
  nature: `
sun|Shines and warms us in the day
moon|Shines in the night sky
star|Twinkles in the night sky
cloud|White or grey, floats in the sky
rain|Drops that fall from the clouds
snow|White and cold, good for sledding
lightning|Bright flash before the thunder
thunder|Loud rumble in a storm
wind|Blows through your hair
storm|Very strong wind and rain
fog|Thick white mist near the ground
rainbow|Colourful arc after the rain
ice|Frozen water
frost|White coat on the ground on a cold night
hail|Lumps of ice falling from the sky
forest|Place with lots of trees
mountain|Very high and rocky
lake|Water with land all around
sea|Big and salty water
river|Flows towards the sea
beach|Where sand meets the water
meadow|Grassy field full of flowers
tree|Has a trunk, branches and leaves
flower|Smells nice and has petals
grass|Green and grows on the lawn
leaf|Green in summer, yellow in autumn
stone|Hard and lies on the ground
valley|Low land between mountains
sky|Above us, blue in the day
spring|Season when the snow melts
summer|Warm season with holidays
autumn|Season when the leaves fall
winter|Cold season with snow
island|Land with water all around
waterfall|Water falling over a cliff
desert|Dry and sandy place
hill|A small mountain
puddle|Small pool of rain on the road
breeze|A gentle little wind
volcano|Mountain that spits out lava
`,
  body: `
head|On top of your body
hair|Grows on your head
eye|You see with it
ear|You hear with it
nose|You smell with it
mouth|You eat and talk with it
tooth|White and hard, you brush it
tongue|In your mouth, it tastes
neck|Between head and body
shoulder|Where the arm joins the body
arm|Goes from shoulder to hand
elbow|The arm's bendy middle
hand|Has five fingers
finger|You have five on each hand
thumb|The short, fat finger
tummy|Where your food goes
back|The opposite of your front
leg|You walk on two of them
knee|Middle of the leg, it bends
foot|At the bottom of your leg
toe|You have five on each foot
heel|The back part of the foot
heart|It beats and pumps blood
skin|Covers your whole body
cheek|On the side of your face
chin|Below your mouth
forehead|Above your eyes
wrist|Joint between hand and arm
chest|The front of your body above the tummy
face|Eyes, nose and mouth are on it
lung|You breathe with it
brain|You think with it
eyebrow|Hairs above your eye
lip|You have one on top and one below
nail|Grows on a finger and gets cut
hip|Where the leg joins the body
ankle|Joint between foot and leg
`,
  home: `
bed|You sleep in it
chair|You sit on it
table|You eat at it
sofa|You watch TV on it
lamp|It shines when it is dark
door|You open it to go in
window|You look out through it
roof|On top of the house
floor|You walk on it
wall|Between the floor and the ceiling
kitchen|Where food is cooked
bathroom|Where you shower and brush your teeth
bedroom|The room with the bed
pillow|Goes under your head
blanket|Keeps you warm in bed
carpet|Lies on the floor
mirror|You see yourself in it
picture|Hangs on the wall
shelf|Books stand on it
cupboard|You keep things in it
stove|You cook on it
oven|You bake bread in it
fridge|Keeps food cold
freezer|Very cold, where ice cream is kept
sink|You wash dishes in it
soap|You wash your hands with it
towel|You dry yourself with it
brush|You comb or sweep with it
plate|Food is served on it
fork|Has prongs, you eat with it
knife|Sharp, you cut with it
spoon|You eat soup with it
glass|You drink from it
mug|Has a handle and holds cocoa
clock|It shows the time
stairs|You walk up and down them
garden|Grass and flowers outside the house
curtain|Hangs by the window
shower|Water falls on you from above
`,
  school: `
school|Where children learn things
teacher|Helps pupils learn
pupil|A child who goes to school
book|You read it
pencil|You write with it
eraser|Rubs out pencil lines
ruler|You draw straight lines with it
scissors|You cut paper with them
glue|Sticks paper together
paper|You draw and write on it
class|Children who sit in the same room
recess|Break when you play outside
homework|Work you do at home
desk|You sit at it in class
maths|Subject with numbers
reading|Looking at words in a book
writing|Putting words on paper
music|Subject where you sing
backpack|You carry your books in it
calculator|Presses buttons to get the answer
library|Where you borrow books
lunch|Meal in the middle of the day
bell|Rings when the lesson ends
crayon|Wax stick for colouring
board|The teacher writes on it
chalk|White stick for writing on a board
notebook|Small book for notes
map|Shows where places are
globe|Round model of the Earth
spelling|Putting letters in the right order
drawing|A picture made with a pencil
test|Questions to see what you know
lesson|One class in the day
sharpener|Makes a pencil pointy
marker|Thick colourful pen
tape|Sticky strip for paper
stapler|Joins papers with metal
paint|Colour you use with a brush
`,
  sports: `
football|Kick the ball into the goal
ball|Round and rolls
goal|Where you want to put the ball
hockey|Game on ice with a puck
tennis|Played with a racket and a yellow ball
golf|You hit a small ball into a hole
swimming|Moving through water
running|Moving fast on your feet
skipping|Jumping over a rope
cycling|Pedalling on two wheels
skiing|Sliding on snow with long skis
skating|Gliding on ice with blades
sledge|You ride it down a snowy hill
gymnastics|Jumps, rolls and flips
handball|Throw the ball into a goal
basketball|Throw the ball through a hoop
volleyball|Hit the ball over the net
badminton|Played with a shuttlecock
dance|Moving to music
chess|Board game with a king and queen
cards|You deal them and play games
dice|Cubes with dots
puzzle|Pieces you fit together
marbles|Small glass balls to play with
tag|One player chases the others
bowling|Roll a ball at the pins
riding|Sitting on a horse
judo|Martial art in white clothes
boxing|Sport with gloves
sailing|Moving over water with the wind
climbing|Going up a wall
game|Something fun to play
play|What children do at recess
win|To come first
team|Players on the same side
racket|You hit a ball with it
referee|Blows the whistle in a match
hopscotch|Jumping on squares chalked on the ground
checkers|Board game with round discs
`,
  vehicles: `
car|Has four wheels and a steering wheel
bus|Many people ride in it
train|Runs on rails
bike|You pedal it
boat|Floats on water
plane|Flies high above the clouds
helicopter|Has a propeller on its roof
truck|Big vehicle that carries goods
tractor|Works on the farm
moped|A small bike with a motor
scooter|You stand on it and kick
skateboard|A board with wheels
tram|Runs on rails through the city
subway|Train that goes underground
taxi|A car you pay to ride in
ferry|Boat that carries cars across water
ship|Very big boat
submarine|Boat that goes under the water
rocket|Shoots up into space
ambulance|Takes sick people to hospital
firetruck|Red truck with a hose
motorbike|Has an engine and two wheels
canoe|You paddle it
wagon|Pulled by a horse or by hand
van|A small truck for goods
camper|You sleep in it on holiday
digger|Digs big holes
balloon|Floats in the sky with hot air
yacht|Fancy sailing boat
jeep|Sturdy car for rough roads
sleigh|Slides over snow
bulldozer|Pushes earth around
wheelchair|A chair with wheels
pram|You push a baby in it
tricycle|A little bike with three wheels
raft|Made of logs and floats
engine|Makes a vehicle go
glider|Plane without an engine
`,
  clothes: `
sweater|Warm top you pull over your head
trousers|Have two legs
jeans|Blue trousers made of denim
skirt|Worn around your waist
dress|One piece for girls
jacket|You wear it outside when it is cold
coat|A long, warm jacket
hat|Has a brim all around
cap|Has a peak at the front
scarf|Keeps your neck warm
mittens|Keep your hands warm, no fingers
gloves|Keep your hands warm, with fingers
socks|You wear them inside your shoes
shoes|You wear them on your feet
boots|You wear them when it rains
slippers|You wear them indoors
sandals|Summer shoes with straps
shorts|Short trousers
shirt|Has buttons and a collar
vest|Top with no sleeves
pyjamas|You sleep in them
overalls|One piece with legs and sleeves
belt|Holds up your trousers
tie|Worn under a shirt collar
suit|Smart jacket and trousers
raincoat|Keeps you dry in the rain
hoodie|Soft top with a hood
tights|Thin and tight, worn on the legs
headband|Keeps hair out of your face
pocket|Where you keep small things
button|You fasten it
zipper|You zip it up
apron|Worn in the kitchen to keep clean
sneakers|Shoes for sports
swimsuit|You wear it to swim
cardigan|Knitted top with buttons
uniform|Same clothes for everyone in a team
beanie|Knitted hat
nightgown|You sleep in it
bowtie|A tie shaped like a butterfly
`,
};
