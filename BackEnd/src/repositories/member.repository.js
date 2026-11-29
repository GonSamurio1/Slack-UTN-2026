import Member from "../models/member.model.js";

// Cuantos miembros como maximo se devuelven para los avatares del Home
const MAX_VISIBLE_MEMBERS = 5;

class MemberRepository {
  async create(idUser, workspaceId, role) {
    return await Member.create({
      id_usuario: idUser,
      espacio_trabajo: workspaceId,
      rol: role,
      // El alta es directa (no hay invitacion pendiente que aceptar)
      invitacion_aceptada: true
    });
  }

  async deleteById(memberId, workspaceId) {
    return await Member.findOneAndDelete({ _id: memberId, espacio_trabajo: workspaceId });
  }

  // Busca una membresía por su _id filtrando por workspace -->
  async getByIdAndWorkspace(memberId, workspaceId) {
    return await Member.findOne({ _id: memberId, espacio_trabajo: workspaceId });
  }

  // Elimina todas las membresías de un workspace -->
  async deleteManyByWorkspaceId(workspaceId) {
    return await Member.deleteMany({ espacio_trabajo: workspaceId });
  }

  async updateRoleById(id, workspaceId, role) {
    return await Member.findOneAndUpdate(
      { _id: id, espacio_trabajo: workspaceId },
      { rol: role },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );
  }

  /*
  Devuelve los workspaces del usuario con el resumen de miembros que necesita
  el Home: la membresia del usuario, los datos del workspace, el total de
  miembros (member_count) y hasta 5 miembros (members) para los avatares.

  Se resuelve con 2 consultas fijas, sin importar cuantos workspaces tenga:
  antes el front pedia la lista de miembros de cada workspace por separado (N+1).
  */
  async getAllWorkspaceByUserId(user_id) {
    // 1. Membresias del usuario, con el workspace populado
    const memberships = await Member
      .find({ id_usuario: user_id, invitacion_aceptada: true })
      .select('rol fecha_creacion espacio_trabajo')
      .populate('espacio_trabajo', 'name fecha_creacion')
      .lean();

    // Descartamos membresias huerfanas (workspace borrado)
    const validMemberships = memberships.filter((membership) => membership.espacio_trabajo);
    const workspaceIds = validMemberships.map((membership) => membership.espacio_trabajo._id);

    // 2. Todos los miembros de esos workspaces en UNA sola consulta
    const allMembers = workspaceIds.length > 0
      ? await Member
        .find({
          espacio_trabajo: { $in: workspaceIds },
          invitacion_aceptada: true
        })
        .select('espacio_trabajo id_usuario fecha_creacion')
        .populate('id_usuario', 'nombre email')
        .sort({ fecha_creacion: 1 })
        .lean()
      : [];

    // Agrupamos en memoria para no volver a consultar la DB
    const membersByWorkspace = new Map();
    for (const member of allMembers) {
      const key = String(member.espacio_trabajo);
      if (!membersByWorkspace.has(key)) {
        membersByWorkspace.set(key, []);
      }
      membersByWorkspace.get(key).push(member);
    }

    // 3. Armamos la respuesta final
    return validMemberships.map((membership) => {
      const workspace = membership.espacio_trabajo;
      const members = membersByWorkspace.get(String(workspace._id)) ?? [];

      return {
        member_id: membership._id,
        member_rol: membership.rol,
        workspace_id: workspace._id,
        workspace_nombre: workspace.name,
        workspace_fecha_creacion: workspace.fecha_creacion,
        member_count: members.length,
        members: members.slice(0, MAX_VISIBLE_MEMBERS).map((member) => ({
          _id: member._id,
          id_usuario: member.id_usuario
        }))
      };
    });
  }

  async getAllMembershipsByWorkspaceId(workspaceId) {
    const result = await Member.find({ espacio_trabajo: workspaceId })
      .populate('id_usuario', 'nombre email')
    return result

  }

  async getMembershipByUserAndWorkspace(userId, workspace_id) {
    return await Member.findOne
      (
        {
          id_usuario: userId,
          espacio_trabajo: workspace_id
        }
      )
  }
}

const memberRepository = new MemberRepository();
export default memberRepository;
