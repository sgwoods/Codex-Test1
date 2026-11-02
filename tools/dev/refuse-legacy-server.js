'use strict';
module.exports = function refuseLegacyServer(name){
  throw new Error(`${name}: standalone listener disabled by the localhost agreement. No server started or stopped. Use npm run local:restart for the game; this auxiliary service is unsupported until migrated.`);
};
