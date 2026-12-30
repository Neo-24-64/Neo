#pragma once

#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "PortSoleilHUD.generated.h"

UCLASS()
class PORTSOLEIL_API APortSoleilHUD : public AHUD
{
	GENERATED_BODY()

public:
	virtual void DrawHUD() override;
};
