import { mount } from 'svelte';
import './index.css';
import SvelteDemo from './SvelteDemo2.svelte';

const target = document.getElementById('root');
if (target) {
    mount(SvelteDemo, { target });
}
