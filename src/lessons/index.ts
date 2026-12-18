import type { Lesson } from '../types';
import { areas } from './areas';
import { cliLifecycle } from './cliLifecycle';
import { declarativeSchema } from './declarativeSchema';
import { eav } from './eav';
import { indexers } from './indexers';
import { caching } from './caching';
import { queuesCron } from './queuesCron';
import { aclAdmin } from './aclAdmin';
import { quoteToOrder } from './quoteToOrder';
import { totalsCollectors } from './totalsCollectors';
import { paymentShipping } from './paymentShipping';
import { lifeOfAddToCart } from './lifeOfAddToCart';
import { lifeOfProductPage } from './lifeOfProductPage';
import { layoutXml } from './layoutXml';
import { eventsObservers } from './eventsObservers';
import { factoriesProxies } from './factoriesProxies';
import { layeredArchitecture } from './layeredArchitecture';
import { moduleAnatomy } from './moduleAnatomy';
import { objectManager } from './objectManager';
import { pluginVsObserver } from './pluginVsObserver';
import { requirejs } from './requirejs';
import { scopes } from './scopes';
import { plugins } from './plugins';
import { preferencesVirtualTypes } from './preferencesVirtualTypes';
import { resourceModels } from './resourceModels';
import { serviceContracts } from './serviceContracts';
import { themesHyva } from './themesHyva';
import { uiComponents } from './uiComponents';
import { requestLifecycle } from './requestLifecycle';
import { webapiGraphql } from './webapiGraphql';

/**
 * Lesson registry. To add a lesson: create a file that exports a `Lesson`,
 * register it here, and make sure its id exists in src/curriculum.ts.
 */
export const lessons: Record<string, Lesson> = {
  [layeredArchitecture.id]: layeredArchitecture,
  [moduleAnatomy.id]: moduleAnatomy,
  [cliLifecycle.id]: cliLifecycle,
  [requestLifecycle.id]: requestLifecycle,
  [areas.id]: areas,
  [webapiGraphql.id]: webapiGraphql,
  [objectManager.id]: objectManager,
  [preferencesVirtualTypes.id]: preferencesVirtualTypes,
  [factoriesProxies.id]: factoriesProxies,
  [plugins.id]: plugins,
  [eventsObservers.id]: eventsObservers,
  [pluginVsObserver.id]: pluginVsObserver,
  [serviceContracts.id]: serviceContracts,
  [resourceModels.id]: resourceModels,
  [declarativeSchema.id]: declarativeSchema,
  [eav.id]: eav,
  [layoutXml.id]: layoutXml,
  [requirejs.id]: requirejs,
  [uiComponents.id]: uiComponents,
  [themesHyva.id]: themesHyva,
  [scopes.id]: scopes,
  [indexers.id]: indexers,
  [caching.id]: caching,
  [queuesCron.id]: queuesCron,
  [aclAdmin.id]: aclAdmin,
  [quoteToOrder.id]: quoteToOrder,
  [totalsCollectors.id]: totalsCollectors,
  [paymentShipping.id]: paymentShipping,
  [lifeOfAddToCart.id]: lifeOfAddToCart,
  [lifeOfProductPage.id]: lifeOfProductPage,
};
