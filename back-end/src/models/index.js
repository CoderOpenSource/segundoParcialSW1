const sequelize = require('../config/database');

const Usuario = require('./Usuario');
const Rol = require('./Rol');
const Permiso = require('./Permiso');
const CodigoVerificacion = require('./CodigoVerificacion');
const Proyecto = require('./Proyecto');
const ArchivoPizarra = require('./ArchivoPizarra');
const ProyectoColaborador = require('./ProyectoColaborador');
const InvitacionProyecto = require('./InvitacionProyecto');

// Usuario → Rol
Usuario.belongsTo(Rol, { foreignKey: 'rolId' });
Rol.hasMany(Usuario, { foreignKey: 'rolId' });

// Rol → Permisos (many-to-many)
Rol.belongsToMany(Permiso, { through: 'rol_permisos', foreignKey: 'rolId' });
Permiso.belongsToMany(Rol, { through: 'rol_permisos', foreignKey: 'permisoId' });

// Proyecto → Usuario (creador)
Proyecto.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'creador' });
Usuario.hasMany(Proyecto, { foreignKey: 'usuarioId', as: 'proyectosCreados' });

// Proyecto → Archivo
Proyecto.hasOne(ArchivoPizarra, { foreignKey: 'proyectoId' });
ArchivoPizarra.belongsTo(Proyecto, { foreignKey: 'proyectoId' });

// Proyecto → Colaboradores (many-to-many)
Proyecto.belongsToMany(Usuario, {
    through: ProyectoColaborador,
    foreignKey: 'proyectoId',
    as: 'colaboradores'
});
Usuario.belongsToMany(Proyecto, {
    through: ProyectoColaborador,
    foreignKey: 'usuarioId',
    as: 'colaboraciones'
});

// Proyecto → Invitaciones (1:N)
Proyecto.hasMany(InvitacionProyecto, {
    foreignKey: 'proyectoId',
    as: 'invitaciones',
    onDelete: 'CASCADE'
});

// Invitación → Proyecto (N:1)
InvitacionProyecto.belongsTo(Proyecto, {
    foreignKey: 'proyectoId',
    as: 'proyecto'
});



module.exports = {
    sequelize,
    Usuario,
    Rol,
    Permiso,
    CodigoVerificacion,
    Proyecto,
    ArchivoPizarra,
    ProyectoColaborador,
    InvitacionProyecto
};
