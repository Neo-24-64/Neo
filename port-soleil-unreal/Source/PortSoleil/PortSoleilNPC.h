#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "PortSoleilNPC.generated.h"

UCLASS()
class PORTSOLEIL_API APortSoleilNPC : public ACharacter
{
	GENERATED_BODY()

public:
	APortSoleilNPC();
	virtual void Tick(float DeltaSeconds) override;
	void TakeDamage(float Amount);
	void SetPolice(bool bValue) { bIsPolice = bValue; }

	bool bIsPolice = false;

private:
	float Health = 100.0f;
	float DecisionTimer = 0.0f;
	bool bDead = false;
	FVector WanderDirection = FVector::ForwardVector;
};
