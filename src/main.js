import './styles/main.css';
import { env } from './config/env.js';
import { createCatalogVm } from './viewmodels/catalog-vm.js';
import { renderCatalog } from './views/catalog/catalog-view.js';

if (env.debug) {
  console.log('[Qatu] env cargado:', env.appEnv);
}

// Pantalla inicial: catálogo paginado (FE-US-12).
// Cuando el router esté listo, cada vista se montará desde sus rutas.
const app = document.querySelector('#app');
const catalogVm = createCatalogVm();
renderCatalog(app, catalogVm);
catalogVm.load(1);
