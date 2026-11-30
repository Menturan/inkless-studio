import * as Comlink from 'comlink';
import { createRasterServiceImpl } from './service';

Comlink.expose(createRasterServiceImpl());
