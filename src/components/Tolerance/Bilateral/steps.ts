export const TOTAL_STEPS = 9;

export const EQUAL_STEP_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the horizontal nominal dimension line.',
  '2 · Mark the nominal value at the exact nominal position.',
  '3 · The upper deviation arrow rises to the positive deviation.',
  '4 · The lower deviation arrow drops to the negative deviation.',
  '5 · Both arrows travel the same distance from the nominal line.',
  '6 · The symmetrical tolerance zone expands on both sides.',
  '7 · The permitted zone is highlighted; everything outside is out of tolerance.',
  '8 · The maximum and minimum limits are marked.',
  '9 · Total tolerance = upper deviation + lower deviation.',
];

export const UNEQUAL_STEP_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the nominal dimension line.',
  '2 · Mark the nominal position at the centre.',
  '3 · The upper deviation arrow rises to the positive deviation.',
  '4 · The lower deviation arrow drops to the (smaller / different) negative deviation.',
  '5 · The two deviations are different — compare the arrow lengths.',
  '6 · The tolerance zone expands asymmetrically.',
  '7 · The permitted zone is highlighted; everything outside is out of tolerance.',
  '8 · The maximum and minimum limits are marked.',
  '9 · Total tolerance = upper deviation + lower deviation.',
];

export const UNILATERAL_POSITIVE_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the nominal dimension line.',
  '2 · Mark the nominal value — this is also the minimum limit.',
  '3 · The upper deviation arrow rises to the positive deviation.',
  '4 · The lower deviation is zero — there is no downward arrow.',
  '5 · All of the variation lies on the positive side of the nominal line.',
  '6 · The tolerance zone grows upward only.',
  '7 · The permitted zone is highlighted; anything below nominal or above the upper limit is out of tolerance.',
  '8 · The maximum limit is above nominal; the minimum limit equals nominal.',
  '9 · Total tolerance = the upper deviation (lower deviation is 0).',
];

export const UNILATERAL_NEGATIVE_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the nominal dimension line.',
  '2 · Mark the nominal value — this is also the maximum limit.',
  '3 · The upper deviation is zero — there is no upward arrow.',
  '4 · The lower deviation arrow drops to the negative deviation.',
  '5 · All of the variation lies on the negative side of the nominal line.',
  '6 · The tolerance zone grows downward only.',
  '7 · The permitted zone is highlighted; anything above nominal or below the lower limit is out of tolerance.',
  '8 · The maximum limit equals nominal; the minimum limit is below nominal.',
  '9 · Total tolerance = the lower deviation (upper deviation is 0).',
];

export const LIMIT_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw a reference line through the middle of the permitted range.',
  '2 · Mark the mid-size — only a reference, the drawing gives limits directly.',
  '3 · The upper limit is read straight off the drawing.',
  '4 · The lower limit is read straight off the drawing.',
  '5 · No addition or subtraction is needed to find either boundary.',
  '6 · The tolerance zone fills the space between the two limits.',
  '7 · The permitted zone is highlighted; any size beyond a limit is rejected.',
  '8 · The upper and lower limit values are marked.',
  '9 · Tolerance = upper limit − lower limit.',
];
