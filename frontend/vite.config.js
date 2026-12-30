import {defineConfig,loadEnv} from 'vite';

export default defineConfig(({mode})=>{
 const env=loadEnv(mode,import.meta.dirname,'');
 return{
  build:{rollupOptions:{input:['index.html','profil.html']}},
  server:{proxy:{'/api':env.API_PROXY_TARGET||'http://127.0.0.1:5000'}},
 };
});
