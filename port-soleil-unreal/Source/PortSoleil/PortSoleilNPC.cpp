#include "PortSoleilNPC.h"

#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Kismet/GameplayStatics.h"
#include "PortSoleilGameMode.h"

APortSoleilNPC::APortSoleilNPC()
{
	PrimaryActorTick.bCanEverTick = true;
	bUseControllerRotationYaw = false;
	GetCharacterMovement()->MaxWalkSpeed = 180.0f;
}

void APortSoleilNPC::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	if (bDead || IsHidden())
	{
		return;
	}
	APawn* PlayerPawn = UGameplayStatics::GetPlayerPawn(this, 0);
	if (bIsPolice && PlayerPawn)
	{
		FVector Direction = PlayerPawn->GetActorLocation() - GetActorLocation();
		Direction.Z = 0.0f;
		if (Direction.Size() < 2800.0f && !Direction.IsNearlyZero())
		{
			AddMovementInput(Direction.GetSafeNormal(), 1.0f);
			return;
		}
	}
	DecisionTimer -= DeltaSeconds;
	if (DecisionTimer <= 0.0f)
	{
		DecisionTimer = FMath::FRandRange(3.0f, 7.0f);
		WanderDirection = FVector(FMath::FRandRange(-1.0f, 1.0f), FMath::FRandRange(-1.0f, 1.0f), 0.0f).GetSafeNormal();
	}
	AddMovementInput(WanderDirection, 0.35f);
}

void APortSoleilNPC::TakeDamage(float Amount)
{
	if (bDead)
	{
		return;
	}
	Health -= Amount;
	if (Health > 0.0f)
	{
		return;
	}
	bDead = true;
	GetMesh()->SetRelativeRotation(FRotator(0.0f, 0.0f, 90.0f));
	GetCapsuleComponent()->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	if (APortSoleilGameMode* GameMode = Cast<APortSoleilGameMode>(UGameplayStatics::GetGameMode(this)))
	{
		GameMode->OnNPCDestroyed();
	}
}
