#include "PortSoleilDrone.h"

#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"
#include "PortSoleilCharacter.h"
#include "PortSoleilGameMode.h"

APortSoleilDrone::APortSoleilDrone()
{
	PrimaryActorTick.bCanEverTick = true;
	DroneMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("DroneMesh"));
	RootComponent = DroneMesh;
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeAsset.Succeeded())
	{
		DroneMesh->SetStaticMesh(CubeAsset.Object);
	}
	DroneMesh->SetRelativeScale3D(FVector(0.8f, 0.8f, 0.35f));
	DroneMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	DroneCollision = CreateDefaultSubobject<UBoxComponent>(TEXT("DroneCollision"));
	DroneCollision->SetupAttachment(DroneMesh);
	DroneCollision->SetBoxExtent(FVector(90.0f, 70.0f, 50.0f));
	DroneCollision->SetCollisionProfileName(TEXT("BlockAll"));
}

void APortSoleilDrone::BeginPlay()
{
	Super::BeginPlay();
	HomeLocation = GetActorLocation();
}

void APortSoleilDrone::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	Phase += DeltaSeconds;
	SetActorLocation(HomeLocation + FVector(FMath::Sin(Phase * 0.5f) * 500.0f, FMath::Cos(Phase * 0.4f) * 500.0f, FMath::Sin(Phase * 2.0f) * 100.0f));
	APawn* PlayerPawn = UGameplayStatics::GetPlayerPawn(this, 0);
	if (!PlayerPawn)
	{
		return;
	}
	FVector Direction = PlayerPawn->GetActorLocation() - GetActorLocation();
	Direction.Z = 0.0f;
	if (!Direction.IsNearlyZero())
	{
		SetActorRotation(Direction.Rotation());
	}
	AttackCooldown -= DeltaSeconds;
	if (Direction.Size() < 2400.0f && AttackCooldown <= 0.0f)
	{
		if (APortSoleilCharacter* Player = Cast<APortSoleilCharacter>(PlayerPawn))
		{
			Player->ReceiveDamage(4.0f);
		}
		AttackCooldown = 2.0f;
	}
}

void APortSoleilDrone::TakeDamage(float Amount)
{
	Health -= Amount;
	if (Health <= 0.0f)
	{
		if (APortSoleilGameMode* GameMode = Cast<APortSoleilGameMode>(UGameplayStatics::GetGameMode(this)))
		{
			GameMode->OnDroneDestroyed();
		}
		Destroy();
	}
}
