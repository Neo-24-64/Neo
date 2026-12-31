#include "PortSoleilHUD.h"

#include "Engine/Canvas.h"
#include "GameFramework/PlayerController.h"
#include "PortSoleilCharacter.h"
#include "PortSoleilGameMode.h"
#include "PortSoleilVehicle.h"

void APortSoleilHUD::DrawHUD()
{
	Super::DrawHUD();
	APortSoleilGameMode* GameMode = Cast<APortSoleilGameMode>(GetWorld()->GetAuthGameMode());
	APlayerController* Controller = GetOwningPlayerController();
	if (!GameMode || !Controller || !Canvas)
	{
		return;
	}
	DrawText(TEXT("RIVAGES D'AMBRE - PORT-SOLEIL"), 10.0f, 10.0f, FLinearColor::White);
	DrawText(*FString::Printf(TEXT("Drones : %d/3   Argent : %d $"), GameMode->GetKills(), GameMode->GetMoney()), 10.0f, 40.0f, FLinearColor(1.0f, 0.72f, 0.43f));
	if (APortSoleilCharacter* Character = Cast<APortSoleilCharacter>(Controller->GetPawn()))
	{
		DrawText(*FString::Printf(TEXT("Sante : %d   Munitions : %d"), static_cast<int32>(Character->GetHealth()), Character->GetAmmo()), 10.0f, 70.0f, FLinearColor::White);
		DrawText(TEXT("ZQSD : marcher   Souris : regarder   Clic : tirer   E : interagir"), 10.0f, Canvas->SizeY - 35.0f, FLinearColor::White);
	}
	else if (Cast<APortSoleilVehicle>(Controller->GetPawn()))
	{
		DrawText(TEXT("Vehicule : ZQSD pour conduire   E : sortir"), 10.0f, 70.0f, FLinearColor::White);
	}
	const float CenterX = Canvas->SizeX * 0.5f;
	const float CenterY = Canvas->SizeY * 0.5f;
	DrawLine(FVector2D(CenterX - 10.0f, CenterY), FVector2D(CenterX + 10.0f, CenterY), FLinearColor::White);
	DrawLine(FVector2D(CenterX, CenterY - 10.0f), FVector2D(CenterX, CenterY + 10.0f), FLinearColor::White);
}
