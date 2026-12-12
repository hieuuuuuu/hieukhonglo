' Study Studio Cloud Desktop App Launcher (0% Python, 0 MB RAM chay ngam, dong bo 24/7 voi Honor Win RT!)
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)

cloudUrl = "https://study-studio-hieusy.hieusy-hust.workers.dev"

chromePaths = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%LocalAppData%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") _
)

browser = ""
For Each p In chromePaths
  If fso.FileExists(p) Then
    browser = p
    Exit For
  End If
Next

appProfile = dir & "\data\desktop_app_profile"
If browser <> "" Then
  cmd = """" & browser & """ --app=" & cloudUrl & " --user-data-dir=""" & appProfile & """ --window-size=1440,900"
  shell.Run cmd, 1, False
Else
  shell.Run cloudUrl, 1, False
End If
