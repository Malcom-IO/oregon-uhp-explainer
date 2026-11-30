/**
 * The script of the project's own explainer page: its styles, and what
 * scripts add (src/site/enhance.ts).
 */
import { enhance } from './enhance';
import './site.css';

if (typeof document !== 'undefined') enhance(document, location.search);
