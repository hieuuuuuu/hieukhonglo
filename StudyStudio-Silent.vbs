' Khoi chay ngam Study Studio (khong hien cua so den CMD)
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)

' Kiem tra xem server cong 8765 da chay chua truoc khi mo moi
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
Set procs = wmi.ExecQuery("Select * from Win32_Process Where CommandLine Like '%study-war-room%server.py%'")
If procs.Count = 0 Then
  shell.Run "pythonw """ & dir & "\server.py""", 0, False
  WScript.Sleep 900
End If
