import {titles} from './catalog.js?v=51';
export default Object.fromEntries(Object.entries(titles).map(([id,title])=>[id,{id,title}]));
