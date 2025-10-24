// syncDatabase.js
const { sequelize } = require('./models');

// Puedes pasar --force o --alter desde consola
const args = process.argv.slice(2);
const useForce = args.includes('--force');
const useAlter = args.includes('--alter') || !useForce;

(async () => {
    try {
        console.log(`🔧 Sincronizando base de datos con: ${useForce ? 'force:true' : 'alter:true'}...`);
        await sequelize.sync({ force: useForce, alter: useAlter });
        console.log('✅ Base de datos sincronizada correctamente');
    } catch (error) {
        console.error('❌ Error al sincronizar la base de datos:', error.message);
        console.error(error);
    } finally {
        process.exit();
    }
})();
