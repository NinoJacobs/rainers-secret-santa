import {defineConfig} from '@neon/config/v1';
export default defineConfig({functions:{santa:{name:'Rainers Secret Santa',source:'server/index.ts',env:{SANTA_RESET_PASSWORD:{value:process.env.SANTA_RESET_PASSWORD,required:true}}}}});
