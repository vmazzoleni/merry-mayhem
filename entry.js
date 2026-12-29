import {cinema} from './regia.js?v=100';
const tv=matchMedia('(min-width: 950px) and (orientation: landscape)').matches;
cinema(!tv)({phase:'entry'});
