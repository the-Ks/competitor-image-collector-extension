!macro NSIS_HOOK_PREINSTALL
  !insertmacro CheckIfAppIsRunning "${MAINBINARYNAME}.exe" "${PRODUCTNAME}"
  IfFileExists "$LOCALAPPDATA\Shanghaiguanlan\data\012-system.db" 0 guanlan_preinstall_backup_done
  IfFileExists "$INSTDIR\sidecars\guanlan-backend.exe" 0 guanlan_preinstall_backup_done

  DetailPrint "正在创建升级前数据备份..."
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i("GUANLAN_DATA_DIR", "$LOCALAPPDATA\Shanghaiguanlan\data").r0'
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i("GUANLAN_DATA_MODE", "formal").r0'
  nsExec::ExecToStack '"$INSTDIR\sidecars\guanlan-backend.exe" backup-create --kind automatic'
  Pop $0
  Pop $1
  StrCmp $0 "0" guanlan_preinstall_backup_done

  MessageBox MB_ICONSTOP|MB_OK "升级前自动备份失败。安装已停止，客户数据未被覆盖。请确认商海观澜已完全退出后重试。"
  Abort

  guanlan_preinstall_backup_done:
!macroend

!macro NSIS_HOOK_POSTINSTALL
  Call CreateOrUpdateDesktopShortcut
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  StrCmp $DeleteAppDataCheckboxState "1" 0 guanlan_uninstall_keep_data
  StrCmp $UpdateMode "1" guanlan_uninstall_keep_data 0
  RMDir /r "$LOCALAPPDATA\Shanghaiguanlan"

  guanlan_uninstall_keep_data:
!macroend
