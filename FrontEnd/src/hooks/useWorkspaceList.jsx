import { useEffect } from "react"
import { getAllWorkspaces } from "../services/workspaceService"
import useRequest from "./useRequest"

/*
Lista de espacios de trabajo del usuario autenticado.

El backend ya devuelve cada workspace enriquecido con `member_count` y hasta
5 `members` para los avatares, asi que alcanza con UN solo fetch.
Antes se pedia la lista de miembros de cada workspace por separado (N+1).
*/
function useWorkspaceList() {

  const { response, error, loading, sendRequest } = useRequest()

  // Con este efecto me aseguro que sendRequest solo se ejecuta una vez
  useEffect(
    () => {
      sendRequest(
        getAllWorkspaces
      )
    },
    []
  )

  function reloadWorkspaces() {
    sendRequest(
      () => getAllWorkspaces()
    )
  }

  return {
    workspaces_response: response,
    workspaces_error: error,
    workspaces_loading: loading,
    reloadWorkspaces
  }
}

export default useWorkspaceList
