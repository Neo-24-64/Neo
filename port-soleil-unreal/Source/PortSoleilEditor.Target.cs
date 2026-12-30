using UnrealBuildTool;

public class PortSoleilEditorTarget : TargetRules
{
	public PortSoleilEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V2;
		IncludeOrderVersion = IncludeOrderVersionVersion.Latest;
		ExtraModuleNames.Add("PortSoleil");
	}
}
