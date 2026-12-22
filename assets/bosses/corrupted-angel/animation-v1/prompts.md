# Anjo — geração das animações

Ferramenta integrada de geração de imagens. Referência: `../concept-v1/three-phases.png`. Os pedidos abaixo seguem a revisão: mãos vazias na fase 1 e armas empunhadas na fase 2.

## Prompt comum

Use case: stylized-concept. Production animation sprite sheet, not concept poster.
REFERENCE IMAGE: approved triptych of the same hooded angel boss. Preserve ivory-white gold-trimmed armor, dark navy hanging cloth, cyan chest gemstone and blue light inside a black faceless hood. IMPORTANT UPDATED DESIGN: PHASE ONE has EMPTY HANDS and uses levitating weapons; PHASE TWO HOLDS the sword and shield. This reverses the weapon arrangement in the reference. Keep the design, change the poses.
Exactly SIX distinct animation drawings in a uniform 3-column 2-row grid, read left to right then next row. Every fullbody silhouette within its own equally-sized square cell, generous transparent margins on all sides including wingtips, claws, weapon tips and halo. Same camera: elevated orthographic 3/4 view facing slightly right, designed for a top-down room action game. Consistent character anatomy, armor, size and drawing quality in all frames. Detailed painted game sprite, dimensional sculptural lighting, high silhouette readability. Genuine transparent RGBA background, no floor, no painted checkerboard, no text, no numbers, no gridlines, no scenery, no detached decorative effect blobs between cells. Actual different drawings for the movement, not repeated static portraits. VFX and traveling motion are added by the engine; poses remain centered in cells.

## grace-hover

PHASE ONE DIVINE IDLE FLOAT CYCLE. Use upright angel design, serene and extremely powerful, large white feather wings and ONE thin cyan halo. Both hands relaxed at sides, completely empty. Long ivory-gold sword floats at a clear distance to the viewer-left and shield floats at clear distance viewer-right, neither touching the hands. Six consecutive wingbeat poses: 1 wings halfway spread downward, 2 wings rise and fold slightly with layered feathers, 3 wings high apex, 4 wings sweep wide outward, 5 wings lower with feathers trailing, 6 wings return halfway. Subtle torso breathing and flowing navy cloth, head remains composed. Feet and weapons anchored around same body location. Wings must show real articulated feather fan changes. No body deforming into monster.

## grace-command

PHASE ONE TELEKINETIC SWORD ATTACK cycle. Angel remains upright and serene in ALL frames, floating, white wings, cyan halo, BOTH HANDS ALWAYS EMPTY, no physical gripping. Shield floats slightly forward at viewer-right and stays protective. Sword moves independently with psychic command: 1 neutral sword upright viewer-left; 2 sword lifts high to viewer-left while angel raises two empty fingers; 3 sword above shoulder poised diagonally; 4 sword lunges/slices horizontally across front at a clear distance from empty hands; 5 sword finishes low viewer-right with torso still calm; 6 sword returns to viewer-left and fingers relax. Preserve real sword shape each frame, no duplicate sword. All objects remain inside each cell.

## sovereign-combo

PHASE TWO PHYSICAL DIVINE SWORD AND SHIELD COMBO. Use same pristine angel but battle-ready, holds sword firmly in right hand and shield on left forearm throughout, large white wings, intact cyan halo. No levitating detached weapons. Six fullbody attack keyframes: 1 planted ready stance shield leading and sword back; 2 crouched shield bash windup wing shoulders contracting; 3 forward shield thrust and back leg extension; 4 sword arm raised high behind shoulder torso twisting for slash; 5 sweeping diagonal sword cut follow-through, cloth and wing feathers trail, sword tip entirely visible; 6 low sword recovery stance shield returns to chest. Strong different anatomical poses with hands gripping correctly, coherent face/armor. No drawn motion trails obscuring sword.

## sovereign-dive

PHASE TWO EXPURGO CELESTIAL TAKEOFF AND DIVE ATTACK — SIX successive FULLBODY poses, each same-scale centered inside its cell. Sword firmly in right hand, shield strapped to left arm through every frame. White feather wings and intact small cyan halo. 1 DEEP CROUCH, compressed knees, wings raised towering ready to downstroke, sword tucked; 2 TAKEOFF, knees extending, wings in powerful downstroke, body lifted upright; 3 FLIGHT APEX, body pitched forward, knees tucked and wings wide braking, looking toward ground, sword orienting toward target; 4 HIGH SPEED DIVE, entire body angled diagonally from upper-left to lower-right, sword extended POINT FIRST DOWN-RIGHT, head behind sword, both wings folded tightly backward along body, shield tucked close, legs trail behind; 5 IMPACT, down on one knee with sword tip driven below ground baseline, shoulders bent forward and wings half open braking; 6 EXTRACTION RECOVERY, standing from kneel with both feet visible and sword being pulled up, shield low and wings settling. Frame4 must be a convincing aerodynamic dive pose, not standing upright, and fit ENTIRELY in square cell. No drawn floor even impact frame; ground VFX added separately. Keep space so wide wings never cross cells.

## berserk-run

PHASE THREE QUADRUPED BERSERKER RUN CYCLE. Use ONLY the final creature at right of reference. NO wings, NO sword, NO shield, NO halo; no horns/tail. Same torn hood with cyan eyes and dark snarling mouth, cracked white-gold armor on enlarged shoulders, muscular gray-pale arms, enormous hooked claws, hunched back, torn navy cloth dragging. Exactly FOUR limbs, two long clawed arms + two crouched hind legs, never extra limbs. Six sequential animal gallop poses facing right: 1 low stalking compression hindlegs tucked; 2 rear legs push body forward one claw reaching; 3 fully extended leap stride with forearms reaching forward and rearlegs back; 4 front claws contact and elbows bend to absorb weight; 5 shoulders rise while hindlegs gather beneath body; 6 compressed return toward pose1. Body stays centered while limb/torso poses change substantially, convincing weight and speed, not six identical poses. No gore.

## berserk-maul

PHASE THREE FERAL CLAW COMBO. Use ONLY rightmost creature reference. NO wings, NO sword, NO shield, NO halo, no horns/tail. Same ruined ivory-gold armor, torn hood cyan eyes, hunched pale muscular quadruped with huge clawed hands and two hindlegs. Six consecutive animal attack poses: 1 low crouch staring at target; 2 left foreclaw raises far back, weight on other forelimb and hindlegs; 3 left claw rakes across low front, torso twisting; 4 right foreclaw raised high preparing second strike while left supports weight; 5 violent forward bite lunge mouth open, shoulders low and claws spread bracing; 6 both claws on ground recovering from overextension, jaws closing. Real aggressive joint movement and weight shift. Preserve creature identity, exactly four limbs, no gore.

## Preparação do fundo

As gerações iniciais trouxeram quadriculado opaco. Uma edição pela mesma ferramenta substituiu somente esse fundo por verde uniforme, preservando as seis poses. O empacotamento remove a cor verde e mantém a transparência dos atlas finais.
